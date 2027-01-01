import { Router } from 'express';
import { z } from 'zod';
import { enrichStory, enrichWriter, getDb, saveDb } from '../db/store.js';
import { getSupabase, isSupabaseEnabled } from '../db/supabaseClient.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { isValidAvatarUrl, privateUser, sanitizeText } from '../utils/helpers.js';

const router = Router();

const updateProfileSchema = z.object({
  displayName: z.string().trim().min(1, 'Display name is required.').max(60),
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters.')
    .max(24)
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores.'),
  bio: z.string().trim().max(400, 'Bio must be 400 characters or fewer.').optional().default(''),
  avatarUrl: z.string().trim().max(500).optional().default(''),
  likesPublic: z.boolean().optional(),
  bookmarksPublic: z.boolean().optional(),
});

// List popular writers (or search writers by username, display name, or bio via ?q=)
router.get('/writers', optionalAuth, (req, res) => {
  const db = getDb();
  const viewerId = req.user?.id || null;
  const rawQ = String(req.query.q || '').trim().toLowerCase().replace(/^@/, '');
  let users = db.users;

  if (rawQ) {
    users = users.filter((u) => {
      const hay = `${u.username} ${u.display_name} ${u.bio || ''}`.toLowerCase();
      return hay.includes(rawQ);
    });
  }

  const writers = users
    .map((u) => enrichWriter(u, viewerId))
    .sort((a, b) => {
      if (rawQ) {
        const aExact = a.username.toLowerCase() === rawQ ? 1 : 0;
        const bExact = b.username.toLowerCase() === rawQ ? 1 : 0;
        if (aExact !== bExact) return bExact - aExact;
        const aStarts = a.username.toLowerCase().startsWith(rawQ) || a.displayName.toLowerCase().startsWith(rawQ) ? 1 : 0;
        const bStarts = b.username.toLowerCase().startsWith(rawQ) || b.displayName.toLowerCase().startsWith(rawQ) ? 1 : 0;
        if (aStarts !== bStarts) return bStarts - aStarts;
      }
      return b.followersCount * 3 + b.totalLikes - (a.followersCount * 3 + a.totalLikes);
    });

  res.json({ writers });
});

// Current user's notifications (derived live from likes, comments, replies & followers)
router.get('/me/notifications', requireAuth, (req, res) => {
  const db = getDb();
  const meId = req.user.id;
  const myStories = db.stories.filter((s) => s.author_id === meId);
  const myStoryMap = new Map(myStories.map((s) => [s.id, s]));
  const myCommentIds = new Set(
    db.comments.filter((c) => c.author_id === meId).map((c) => c.id)
  );
  const notifications = [];

  // 1. Likes on my stories (skip self-likes)
  for (const like of db.likes) {
    const story = myStoryMap.get(like.story_id);
    if (!story || like.user_id === meId) continue;
    const actor = db.users.find((u) => u.id === like.user_id);
    if (!actor) continue;
    notifications.push({
      id: `like-${like.user_id}-${like.story_id}`,
      type: 'like',
      actor: {
        id: actor.id,
        username: actor.username,
        displayName: actor.display_name,
        avatarUrl: actor.avatar_url || '',
      },
      message: `liked your story`,
      storyTitle: story.title,
      link: `/story/${story.slug}`,
      createdAt: like.created_at,
    });
  }

  // 2. Comments on my stories & replies to my comments (skip self-comments)
  for (const comment of db.comments) {
    if (comment.author_id === meId) continue;
    const story = db.stories.find((s) => s.id === comment.story_id);
    if (!story) continue;
    const actor = db.users.find((u) => u.id === comment.author_id);
    if (!actor) continue;

    const isReplyToMe = comment.parent_id && myCommentIds.has(comment.parent_id);
    const isCommentOnMyStory = myStoryMap.has(comment.story_id);
    if (!isReplyToMe && !isCommentOnMyStory) continue;

    notifications.push({
      id: `comment-${comment.id}`,
      type: isReplyToMe ? 'reply' : 'comment',
      actor: {
        id: actor.id,
        username: actor.username,
        displayName: actor.display_name,
        avatarUrl: actor.avatar_url || '',
      },
      message: isReplyToMe ? `replied to your comment on` : `commented on`,
      storyTitle: story.title,
      snippet: String(comment.body || '').slice(0, 90),
      link: `/story/${story.slug}#comments`,
      createdAt: comment.created_at,
    });
  }

  // 3. New followers
  for (const follow of db.followers) {
    if (follow.following_id !== meId || follow.follower_id === meId) continue;
    const actor = db.users.find((u) => u.id === follow.follower_id);
    if (!actor) continue;
    notifications.push({
      id: `follow-${follow.follower_id}`,
      type: 'follow',
      actor: {
        id: actor.id,
        username: actor.username,
        displayName: actor.display_name,
        avatarUrl: actor.avatar_url || '',
      },
      message: `started following you`,
      storyTitle: '',
      link: `/profile/${actor.username}`,
      createdAt: follow.created_at,
    });
  }

  // 4. New published stories from writers I follow
  const followingIds = new Set(
    db.followers.filter((f) => f.follower_id === meId).map((f) => f.following_id)
  );
  if (followingIds.size > 0) {
    for (const story of db.stories) {
      if (story.status !== 'published' || !followingIds.has(story.author_id)) continue;
      const actor = db.users.find((u) => u.id === story.author_id);
      if (!actor) continue;
      notifications.push({
        id: `story-${story.id}`,
        type: 'story',
        actor: {
          id: actor.id,
          username: actor.username,
          displayName: actor.display_name,
          avatarUrl: actor.avatar_url || '',
        },
        message: `published a new story`,
        storyTitle: story.title,
        snippet: String(story.description || '').slice(0, 90),
        link: `/story/${story.slug}`,
        createdAt: story.published_at || story.created_at,
      });
    }
  }

  notifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  res.json({
    notifications: notifications.slice(0, 40),
  });
});

// Followers list for a user
router.get('/:username/followers', optionalAuth, (req, res) => {
  const db = getDb();
  const viewerId = req.user?.id || null;
  const target = db.users.find(
    (u) => u.username.toLowerCase() === req.params.username.toLowerCase()
  );
  if (!target) return res.status(404).json({ error: 'Writer not found.' });

  const users = db.followers
    .filter((f) => f.following_id === target.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((f) => db.users.find((u) => u.id === f.follower_id))
    .filter(Boolean)
    .map((u) => enrichWriter(u, viewerId));

  res.json({ users });
});

// Following list for a user
router.get('/:username/following', optionalAuth, (req, res) => {
  const db = getDb();
  const viewerId = req.user?.id || null;
  const target = db.users.find(
    (u) => u.username.toLowerCase() === req.params.username.toLowerCase()
  );
  if (!target) return res.status(404).json({ error: 'Writer not found.' });

  const users = db.followers
    .filter((f) => f.follower_id === target.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((f) => db.users.find((u) => u.id === f.following_id))
    .filter(Boolean)
    .map((u) => enrichWriter(u, viewerId));

  res.json({ users });
});

// Current user's bookmarks
router.get('/me/bookmarks', requireAuth, (req, res) => {
  const db = getDb();
  const bookmarks = db.bookmarks
    .filter((b) => b.user_id === req.user.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((b) => db.stories.find((s) => s.id === b.story_id && s.status === 'published'))
    .filter(Boolean)
    .map((s) => enrichStory(s, req.user.id));

  res.json({ stories: bookmarks });
});

const avatarUploadSchema = z.object({
  dataUrl: z.string().min(30, 'Invalid image data.'),
});

const ALLOWED_IMAGE_TYPES = new Map([
  ['image/jpeg', 'jpg'],
  ['image/jpg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);

// Upload profile photo to Supabase Storage ("avatars" public bucket)
router.post('/me/avatar', requireAuth, async (req, res, next) => {
  try {
    const parsed = avatarUploadSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please choose a valid image file.' });
    }

    const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
      parsed.data.dataUrl
    );
    if (!match) {
      return res.status(400).json({ error: 'Only JPG, PNG, or WebP images are allowed.' });
    }

    const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
    const ext = ALLOWED_IMAGE_TYPES.get(match[1]) || 'jpg';
    const buffer = Buffer.from(match[2], 'base64');

    const MAX_BYTES = 2 * 1024 * 1024; // 2 MB after client-side compression
    if (buffer.length > MAX_BYTES) {
      return res.status(400).json({ error: 'Compressed image is still larger than 2 MB. Please try another photo.' });
    }

    let publicUrl = parsed.data.dataUrl;

    if (isSupabaseEnabled()) {
      const supabase = getSupabase();
      const filePath = `${req.user.id}/avatar-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, buffer, {
          contentType: mimeType,
          upsert: true,
        });

      if (uploadError) {
        return res.status(500).json({
          error: `Upload failed: ${uploadError.message}. Make sure the public "avatars" bucket exists in Supabase Storage.`,
        });
      }

      const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(filePath);
      publicUrl = urlData?.publicUrl || '';
    }

    req.user.avatar_url = publicUrl;
    req.user.updated_at = new Date().toISOString();
    saveDb();

    return res.json({ user: privateUser(req.user), avatarUrl: publicUrl });
  } catch (err) {
    next(err);
  }
});

// Remove profile photo
router.delete('/me/avatar', requireAuth, async (req, res, next) => {
  try {
    const oldUrl = req.user.avatar_url || '';

    if (isSupabaseEnabled() && oldUrl.includes('/storage/v1/object/public/avatars/')) {
      const filePath = oldUrl.split('/storage/v1/object/public/avatars/')[1]?.split('?')[0];
      if (filePath) {
        const supabase = getSupabase();
        await supabase.storage.from('avatars').remove([decodeURIComponent(filePath)]).catch(() => {});
      }
    }

    req.user.avatar_url = '';
    req.user.updated_at = new Date().toISOString();
    saveDb();

    return res.json({ user: privateUser(req.user) });
  } catch (err) {
    next(err);
  }
});

// Update own profile
router.put('/me', requireAuth, (req, res) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const { displayName, username, bio, avatarUrl, likesPublic, bookmarksPublic } = parsed.data;
  if (!isValidAvatarUrl(avatarUrl)) {
    return res.status(400).json({ error: 'Avatar URL must start with http:// or https://.' });
  }

  const db = getDb();
  const conflict = db.users.find(
    (u) => u.id !== req.user.id && u.username.toLowerCase() === username.toLowerCase()
  );
  if (conflict) {
    return res.status(409).json({ error: 'That username is already taken.' });
  }

  req.user.display_name = sanitizeText(displayName, 60);
  req.user.username = username;
  req.user.bio = sanitizeText(bio, 400);
  req.user.avatar_url = avatarUrl;
  if (typeof likesPublic === 'boolean') req.user.likes_public = likesPublic;
  if (typeof bookmarksPublic === 'boolean') req.user.bookmarks_public = bookmarksPublic;
  req.user.updated_at = new Date().toISOString();
  saveDb();

  return res.json({ user: privateUser(req.user) });
});

// Get public user profile by username
router.get('/:username', optionalAuth, (req, res) => {
  const db = getDb();
  const viewerId = req.user?.id || null;
  const user = db.users.find(
    (u) => u.username.toLowerCase() === req.params.username.toLowerCase()
  );
  if (!user) {
    return res.status(404).json({ error: 'Writer not found.' });
  }

  const isOwner = viewerId === user.id;
  const profile = enrichWriter(user, viewerId);

  const publishedStories = db.stories
    .filter((s) => s.author_id === user.id && s.status === 'published')
    .sort((a, b) => new Date(b.published_at || b.created_at) - new Date(a.published_at || a.created_at))
    .map((s) => enrichStory(s, viewerId));

  const drafts = isOwner
    ? db.stories
        .filter((s) => s.author_id === user.id && s.status === 'draft')
        .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
        .map((s) => enrichStory(s, viewerId))
    : [];

  const canSeeLikes = isOwner || Boolean(user.likes_public);
  const likedStories = canSeeLikes
    ? db.likes
        .filter((l) => l.user_id === user.id)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .map((l) => db.stories.find((s) => s.id === l.story_id && s.status === 'published'))
        .filter(Boolean)
        .map((s) => enrichStory(s, viewerId))
    : [];

  const canSeeBookmarks = isOwner || Boolean(user.bookmarks_public);
  const bookmarkedStories = canSeeBookmarks
    ? db.bookmarks
        .filter((b) => b.user_id === user.id)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .map((b) => db.stories.find((s) => s.id === b.story_id && s.status === 'published'))
        .filter(Boolean)
        .map((s) => enrichStory(s, viewerId))
    : [];

  return res.json({
    profile,
    isOwner,
    publishedStories,
    drafts,
    canSeeLikes,
    likedStories,
    canSeeBookmarks,
    bookmarkedStories,
  });
});

// Toggle follow / unfollow
router.post('/:username/follow', requireAuth, (req, res) => {
  const db = getDb();
  const target = db.users.find(
    (u) => u.username.toLowerCase() === req.params.username.toLowerCase()
  );
  if (!target) {
    return res.status(404).json({ error: 'Writer not found.' });
  }
  if (target.id === req.user.id) {
    return res.status(400).json({ error: 'You cannot follow yourself.' });
  }

  const existingIdx = db.followers.findIndex(
    (f) => f.follower_id === req.user.id && f.following_id === target.id
  );
  let following;
  if (existingIdx >= 0) {
    db.followers.splice(existingIdx, 1);
    following = false;
  } else {
    db.followers.push({
      follower_id: req.user.id,
      following_id: target.id,
      created_at: new Date().toISOString(),
    });
    following = true;
  }
  saveDb();

  const followersCount = db.followers.filter((f) => f.following_id === target.id).length;
  return res.json({ following, followersCount });
});

export default router;
