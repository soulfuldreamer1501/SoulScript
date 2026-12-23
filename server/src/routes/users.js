import { Router } from 'express';
import { z } from 'zod';
import { enrichStory, enrichWriter, getDb, saveDb } from '../db/store.js';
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

// List popular writers
router.get('/writers', optionalAuth, (req, res) => {
  const db = getDb();
  const viewerId = req.user?.id || null;
  const writers = db.users
    .map((u) => enrichWriter(u, viewerId))
    .sort((a, b) => b.followersCount * 3 + b.totalLikes - (a.followersCount * 3 + a.totalLikes));
  res.json({ writers });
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
