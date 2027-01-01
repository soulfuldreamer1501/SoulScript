import { createClient } from '@supabase/supabase-js';
import { publicUser } from './utils.js';

export function getSupabase(env) {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Fetches relational snapshot needed for enrichment endpoints.
 * Keeps queries fast and strictly typed against Supabase PostgreSQL.
 */
export async function loadSnapshot(supabase) {
  const [
    usersRes,
    categoriesRes,
    storiesRes,
    tagsRes,
    commentsRes,
    likesRes,
    followersRes,
    bookmarksRes,
    communitiesRes,
    communityMembersRes,
  ] = await Promise.all([
    supabase.from('users').select('*'),
    supabase.from('categories').select('*').order('id', { ascending: true }),
    supabase.from('stories').select('*'),
    supabase.from('story_tags').select('story_id, tag'),
    supabase.from('comments').select('*'),
    supabase.from('likes').select('user_id, story_id, created_at'),
    supabase.from('followers').select('follower_id, following_id, created_at'),
    supabase.from('bookmarks').select('user_id, story_id, created_at'),
    supabase.from('communities').select('*'),
    supabase.from('community_members').select('*'),
  ]);

  const err =
    usersRes.error ||
    categoriesRes.error ||
    storiesRes.error ||
    tagsRes.error ||
    commentsRes.error ||
    likesRes.error ||
    followersRes.error ||
    bookmarksRes.error;
  if (err) throw new Error(err.message);

  return {
    users: usersRes.data || [],
    categories: categoriesRes.data || [],
    stories: storiesRes.data || [],
    storyTags: tagsRes.data || [],
    comments: commentsRes.data || [],
    likes: likesRes.data || [],
    followers: followersRes.data || [],
    bookmarks: bookmarksRes.data || [],
    communities: communitiesRes.error ? [] : communitiesRes.data || [],
    communityMembers: communityMembersRes.error ? [] : communityMembersRes.data || [],
  };
}

export function canViewStory(db, story, viewerId = null) {
  if (!story) return false;
  if (story.status === 'draft') {
    return Boolean(viewerId && story.author_id === viewerId);
  }
  const visibility = story.visibility || 'public';
  if (visibility !== 'community') return true;
  if (!viewerId) return false;
  if (story.author_id === viewerId) return true;
  const community = (db.communities || []).find((cm) => cm.owner_id === story.author_id);
  if (!community) return false;
  return (db.communityMembers || []).some(
    (m) => m.community_id === community.id && m.user_id === viewerId && m.status === 'approved'
  );
}

export function enrichCommunity(db, community, viewerId = null) {
  if (!community) return null;
  const owner = db.users.find((u) => u.id === community.owner_id);
  const members = (db.communityMembers || []).filter((m) => m.community_id === community.id);
  const approvedCount = members.filter((m) => m.status === 'approved').length;
  const pendingCount = members.filter((m) => m.status === 'pending').length;
  const communityStoriesCount = db.stories.filter(
    (s) => s.author_id === community.owner_id && s.status === 'published' && s.visibility === 'community'
  ).length;

  let membershipStatus = 'none';
  if (viewerId) {
    if (viewerId === community.owner_id) {
      membershipStatus = 'owner';
    } else {
      const row = members.find((m) => m.user_id === viewerId);
      if (row) membershipStatus = row.status; // 'pending' | 'approved'
    }
  }

  return {
    id: community.id,
    name: community.name,
    description: community.description || '',
    owner: publicUser(owner),
    membersCount: approvedCount,
    pendingCount: viewerId === community.owner_id ? pendingCount : 0,
    communityStoriesCount,
    membershipStatus,
    createdAt: community.created_at,
    updatedAt: community.updated_at,
  };
}

export function enrichStory(db, story, viewerId = null) {
  const author = db.users.find((u) => u.id === story.author_id);
  const category = db.categories.find((c) => c.slug === story.category_slug) || {
    slug: story.category_slug,
    name: story.category_slug,
    color: '#68615B',
  };
  const tags = db.storyTags.filter((t) => t.story_id === story.id).map((t) => t.tag);
  const likesCount = db.likes.filter((l) => l.story_id === story.id).length;
  const commentsCount = db.comments.filter((c) => c.story_id === story.id).length;
  const isLiked = viewerId
    ? db.likes.some((l) => l.story_id === story.id && l.user_id === viewerId)
    : false;
  const isBookmarked = viewerId
    ? db.bookmarks.some((b) => b.story_id === story.id && b.user_id === viewerId)
    : false;
  const isFollowingAuthor =
    viewerId && author
      ? db.followers.some((f) => f.follower_id === viewerId && f.following_id === author.id)
      : false;

  return {
    id: story.id,
    slug: story.slug,
    title: story.title,
    description:
      story.description ||
      story.content.slice(0, 180).trim() + (story.content.length > 180 ? '...' : ''),
    content: story.content,
    category: {
      slug: category.slug,
      name: category.name,
      color: category.color,
    },
    tags,
    status: story.status,
    readingTime: story.reading_time,
    viewsCount: story.views_count || 0,
    coverTone: story.cover_tone || 'amber',
    visibility: story.visibility || 'public',
    voiceNoteUrl: story.voice_note_url || '',
    voiceNoteDuration: Number(story.voice_note_duration) || 0,
    likesCount,
    commentsCount,
    isLiked,
    isBookmarked,
    isFollowingAuthor,
    author: publicUser(author),
    publishedAt: story.published_at || story.created_at,
    createdAt: story.created_at,
    updatedAt: story.updated_at,
  };
}

export function enrichWriter(db, user, viewerId = null) {
  const publishedStories = db.stories.filter(
    (s) => s.author_id === user.id && s.status === 'published'
  );
  const totalLikes = publishedStories.reduce(
    (acc, s) => acc + db.likes.filter((l) => l.story_id === s.id).length,
    0
  );
  const followersCount = db.followers.filter((f) => f.following_id === user.id).length;
  const followingCount = db.followers.filter((f) => f.follower_id === user.id).length;
  const isFollowing = viewerId
    ? db.followers.some((f) => f.follower_id === viewerId && f.following_id === user.id)
    : false;

  return {
    ...publicUser(user),
    storiesCount: publishedStories.length,
    followersCount,
    followingCount,
    totalLikes,
    isFollowing,
  };
}
