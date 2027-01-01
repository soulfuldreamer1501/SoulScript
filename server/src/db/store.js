import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildSeedDatabase } from './seedData.js';
import { publicUser } from '../utils/helpers.js';
import {
  fetchAllFromSupabase,
  isSupabaseEnabled,
  syncSnapshotToSupabase,
} from './supabaseClient.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

let state = null;
let lastSyncedSnapshot = null;

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export async function initDb() {
  if (isSupabaseEnabled()) {
    try {
      state = await fetchAllFromSupabase();
      lastSyncedSnapshot = clone(state);
      console.log(
        `[DB] Connected to Supabase PostgreSQL (${state.users.length} users, ${state.categories.length} categories, ${state.stories.length} stories)`
      );
      return state;
    } catch (err) {
      console.error('[DB] Failed to connect to Supabase:', err.message);
      throw err;
    }
  }
  return loadDb();
}

export function loadDb() {
  if (state) return state;
  ensureDir();
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      state = JSON.parse(raw);
      return state;
    } catch (err) {
      console.warn('Failed to parse local db.json, reseeding:', err.message);
    }
  }
  state = buildSeedDatabase();
  saveDb();
  return state;
}

export function saveDb() {
  if (!state) return;
  if (isSupabaseEnabled()) {
    const prev = lastSyncedSnapshot || {
      users: [],
      categories: [],
      stories: [],
      storyTags: [],
      comments: [],
      likes: [],
      followers: [],
      bookmarks: [],
    };
    const next = clone(state);
    lastSyncedSnapshot = next;
    syncSnapshotToSupabase(prev, next);
    return;
  }
  ensureDir();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function getDb() {
  return loadDb();
}

export function enrichStory(story, viewerId = null) {
  const db = getDb();
  const author = db.users.find((u) => u.id === story.author_id);
  const category = db.categories.find((c) => c.slug === story.category_slug) || {
    slug: story.category_slug,
    name: story.category_slug,
    color: '#68615B',
  };
  const tags = db.storyTags
    .filter((t) => t.story_id === story.id)
    .map((t) => t.tag);
  const likesCount = db.likes.filter((l) => l.story_id === story.id).length;
  const commentsCount = db.comments.filter((c) => c.story_id === story.id).length;
  const isLiked = viewerId
    ? db.likes.some((l) => l.story_id === story.id && l.user_id === viewerId)
    : false;
  const isBookmarked = viewerId
    ? db.bookmarks.some((b) => b.story_id === story.id && b.user_id === viewerId)
    : false;
  const isFollowingAuthor = viewerId && author
    ? db.followers.some((f) => f.follower_id === viewerId && f.following_id === author.id)
    : false;

  return {
    id: story.id,
    slug: story.slug,
    title: story.title,
    description: story.description || story.content.slice(0, 180).trim() + (story.content.length > 180 ? '...' : ''),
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

export function enrichWriter(user, viewerId = null) {
  const db = getDb();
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
