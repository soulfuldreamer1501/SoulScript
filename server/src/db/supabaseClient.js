import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';

let client = null;

export function isSupabaseEnabled() {
  return env.dbDriver === 'supabase' && Boolean(env.supabaseUrl) && Boolean(env.supabaseServiceKey);
}

export function getSupabase() {
  if (!isSupabaseEnabled()) return null;
  if (!client) {
    client = createClient(env.supabaseUrl, env.supabaseServiceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return client;
}

export async function fetchAllFromSupabase() {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Supabase is not configured.');

  const [
    usersRes,
    categoriesRes,
    storiesRes,
    tagsRes,
    commentsRes,
    likesRes,
    followersRes,
    bookmarksRes,
  ] = await Promise.all([
    supabase.from('users').select('*'),
    supabase.from('categories').select('*').order('id', { ascending: true }),
    supabase.from('stories').select('*'),
    supabase.from('story_tags').select('story_id, tag'),
    supabase.from('comments').select('*'),
    supabase.from('likes').select('user_id, story_id, created_at'),
    supabase.from('followers').select('follower_id, following_id, created_at'),
    supabase.from('bookmarks').select('user_id, story_id, created_at'),
  ]);

  const firstError =
    usersRes.error ||
    categoriesRes.error ||
    storiesRes.error ||
    tagsRes.error ||
    commentsRes.error ||
    likesRes.error ||
    followersRes.error ||
    bookmarksRes.error;

  if (firstError) {
    throw new Error(`Supabase query failed: ${firstError.message}`);
  }

  return {
    users: usersRes.data || [],
    categories: categoriesRes.data || [],
    stories: storiesRes.data || [],
    storyTags: tagsRes.data || [],
    comments: commentsRes.data || [],
    likes: likesRes.data || [],
    followers: followersRes.data || [],
    bookmarks: bookmarksRes.data || [],
  };
}

/**
 * Syncs a snapshot delta safely into Supabase PostgreSQL.
 * Uses primary keys / unique constraints to upsert current records and remove deleted rows.
 */
export async function syncSnapshotToSupabase(prev, next) {
  const supabase = getSupabase();
  if (!supabase) return;

  try {
    // 1. Users (upsert changed/new)
    const prevUsersMap = new Map((prev.users || []).map((u) => [u.id, JSON.stringify(u)]));
    const changedUsers = (next.users || []).filter(
      (u) => prevUsersMap.get(u.id) !== JSON.stringify(u)
    );
    if (changedUsers.length > 0) {
      const { error } = await supabase.from('users').upsert(changedUsers, { onConflict: 'id' });
      if (error) console.error('[Supabase sync users]', error.message);
    }

    // 2. Stories (upsert changed/new, delete removed)
    const prevStoriesMap = new Map((prev.stories || []).map((s) => [s.id, JSON.stringify(s)]));
    const nextStoryIds = new Set((next.stories || []).map((s) => s.id));
    const changedStories = (next.stories || []).filter(
      (s) => prevStoriesMap.get(s.id) !== JSON.stringify(s)
    );
    const removedStoryIds = (prev.stories || []).filter((s) => !nextStoryIds.has(s.id)).map((s) => s.id);
    if (changedStories.length > 0) {
      const { error } = await supabase.from('stories').upsert(changedStories, { onConflict: 'id' });
      if (error) console.error('[Supabase sync stories]', error.message);
    }
    if (removedStoryIds.length > 0) {
      const { error } = await supabase.from('stories').delete().in('id', removedStoryIds);
      if (error) console.error('[Supabase delete stories]', error.message);
    }

    // 3. Story Tags (diff by story_id+tag)
    const tagKey = (t) => `${t.story_id}::${t.tag}`;
    const prevTagKeys = new Set((prev.storyTags || []).map(tagKey));
    const nextTagKeys = new Set((next.storyTags || []).map(tagKey));
    const addedTags = (next.storyTags || []).filter((t) => !prevTagKeys.has(tagKey(t)));
    const removedTags = (prev.storyTags || []).filter((t) => !nextTagKeys.has(tagKey(t)));
    if (addedTags.length > 0) {
      const { error } = await supabase.from('story_tags').upsert(addedTags, { onConflict: 'story_id,tag' });
      if (error) console.error('[Supabase sync story_tags]', error.message);
    }
    for (const t of removedTags) {
      await supabase.from('story_tags').delete().match({ story_id: t.story_id, tag: t.tag });
    }

    // 4. Comments (upsert changed/new, delete removed)
    const prevCommentsMap = new Map((prev.comments || []).map((c) => [c.id, JSON.stringify(c)]));
    const nextCommentIds = new Set((next.comments || []).map((c) => c.id));
    const changedComments = (next.comments || []).filter(
      (c) => prevCommentsMap.get(c.id) !== JSON.stringify(c)
    );
    const removedCommentIds = (prev.comments || []).filter((c) => !nextCommentIds.has(c.id)).map((c) => c.id);
    if (changedComments.length > 0) {
      const { error } = await supabase.from('comments').upsert(changedComments, { onConflict: 'id' });
      if (error) console.error('[Supabase sync comments]', error.message);
    }
    if (removedCommentIds.length > 0) {
      const { error } = await supabase.from('comments').delete().in('id', removedCommentIds);
      if (error) console.error('[Supabase delete comments]', error.message);
    }

    // 5. Likes
    const pairKey = (a, b) => `${a}::${b}`;
    const prevLikes = new Set((prev.likes || []).map((l) => pairKey(l.user_id, l.story_id)));
    const nextLikes = new Set((next.likes || []).map((l) => pairKey(l.user_id, l.story_id)));
    const addedLikes = (next.likes || []).filter((l) => !prevLikes.has(pairKey(l.user_id, l.story_id)));
    const removedLikes = (prev.likes || []).filter((l) => !nextLikes.has(pairKey(l.user_id, l.story_id)));
    if (addedLikes.length > 0) {
      const { error } = await supabase.from('likes').upsert(addedLikes, { onConflict: 'user_id,story_id' });
      if (error) console.error('[Supabase sync likes]', error.message);
    }
    for (const l of removedLikes) {
      await supabase.from('likes').delete().match({ user_id: l.user_id, story_id: l.story_id });
    }

    // 6. Followers
    const prevFollows = new Set((prev.followers || []).map((f) => pairKey(f.follower_id, f.following_id)));
    const nextFollows = new Set((next.followers || []).map((f) => pairKey(f.follower_id, f.following_id)));
    const addedFollows = (next.followers || []).filter((f) => !prevFollows.has(pairKey(f.follower_id, f.following_id)));
    const removedFollows = (prev.followers || []).filter((f) => !nextFollows.has(pairKey(f.follower_id, f.following_id)));
    if (addedFollows.length > 0) {
      const { error } = await supabase.from('followers').upsert(addedFollows, { onConflict: 'follower_id,following_id' });
      if (error) console.error('[Supabase sync followers]', error.message);
    }
    for (const f of removedFollows) {
      await supabase.from('followers').delete().match({ follower_id: f.follower_id, following_id: f.following_id });
    }

    // 7. Bookmarks
    const prevBookmarks = new Set((prev.bookmarks || []).map((b) => pairKey(b.user_id, b.story_id)));
    const nextBookmarks = new Set((next.bookmarks || []).map((b) => pairKey(b.user_id, b.story_id)));
    const addedBookmarks = (next.bookmarks || []).filter((b) => !prevBookmarks.has(pairKey(b.user_id, b.story_id)));
    const removedBookmarks = (prev.bookmarks || []).filter((b) => !nextBookmarks.has(pairKey(b.user_id, b.story_id)));
    if (addedBookmarks.length > 0) {
      const { error } = await supabase.from('bookmarks').upsert(addedBookmarks, { onConflict: 'user_id,story_id' });
      if (error) console.error('[Supabase sync bookmarks]', error.message);
    }
    for (const b of removedBookmarks) {
      await supabase.from('bookmarks').delete().match({ user_id: b.user_id, story_id: b.story_id });
    }
  } catch (err) {
    console.error('[Supabase sync error]', err.message);
  }
}
