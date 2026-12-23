import { Router } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { enrichStory, enrichWriter, getDb, saveDb } from '../db/store.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import {
  calculateReadingTime,
  normalizeTag,
  pickCoverTone,
  sanitizeText,
  slugify,
} from '../utils/helpers.js';

const router = Router();

const storyInputSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(140),
  description: z.string().trim().max(320).optional().default(''),
  content: z.string().trim().min(10, 'Write at least a few words for your story.').max(100000),
  categorySlug: z.string().trim().min(1, 'Please choose a category.'),
  tags: z.array(z.string()).max(8, 'You can add up to 8 tags.').optional().default([]),
  status: z.enum(['draft', 'published']).optional().default('draft'),
});

// Homepage curated discovery feed
router.get('/feed', optionalAuth, (req, res) => {
  const db = getDb();
  const viewerId = req.user?.id || null;
  const published = db.stories.filter((s) => s.status === 'published');
  const enriched = published.map((s) => enrichStory(s, viewerId));

  const trending = [...enriched]
    .sort((a, b) => (b.likesCount * 5 + b.commentsCount * 6 + b.viewsCount * 0.05) - (a.likesCount * 5 + a.commentsCount * 6 + a.viewsCount * 0.05))
    .slice(0, 6);

  const recent = [...enriched]
    .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
    .slice(0, 6);

  const mostLiked = [...enriched]
    .sort((a, b) => b.likesCount - a.likesCount || new Date(b.publishedAt) - new Date(a.publishedAt))
    .slice(0, 6);

  const recommended = [...enriched]
    .sort((a, b) => (b.readingTime <= 3 ? 2 : 0) + b.commentsCount * 2 + b.likesCount - ((a.readingTime <= 3 ? 2 : 0) + a.commentsCount * 2 + a.likesCount))
    .slice(0, 4);

  const popularWriters = db.users
    .map((u) => enrichWriter(u, viewerId))
    .filter((w) => w.storiesCount > 0)
    .sort((a, b) => b.followersCount * 3 + b.totalLikes - (a.followersCount * 3 + a.totalLikes))
    .slice(0, 6);

  const popularTagsMap = new Map();
  for (const t of db.storyTags) {
    const story = published.find((s) => s.id === t.story_id);
    if (!story) continue;
    popularTagsMap.set(t.tag, (popularTagsMap.get(t.tag) || 0) + 1);
  }
  const popularTags = [...popularTagsMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([tag, count]) => ({ tag, count }));

  res.json({
    trending,
    recent,
    mostLiked,
    recommended,
    popularWriters,
    popularTags,
  });
});

// List, search, and filter stories
router.get('/', optionalAuth, (req, res) => {
  const db = getDb();
  const viewerId = req.user?.id || null;
  const q = String(req.query.q || '').trim().toLowerCase();
  const category = String(req.query.category || '').trim().toLowerCase();
  const tag = String(req.query.tag || '').trim().toLowerCase();
  const author = String(req.query.author || '').trim().toLowerCase();
  const sort = String(req.query.sort || 'recent').toLowerCase();
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 24));

  let stories = db.stories.filter((s) => s.status === 'published');

  if (category && category !== 'all') {
    stories = stories.filter((s) => s.category_slug.toLowerCase() === category);
  }

  if (tag) {
    const matchingIds = new Set(
      db.storyTags
        .filter((t) => t.tag.toLowerCase() === tag)
        .map((t) => t.story_id)
    );
    stories = stories.filter((s) => matchingIds.has(s.id));
  }

  if (author) {
    const authorUser = db.users.find((u) => u.username.toLowerCase() === author);
    stories = authorUser ? stories.filter((s) => s.author_id === authorUser.id) : [];
  }

  let enriched = stories.map((s) => enrichStory(s, viewerId));

  if (q) {
    enriched = enriched.filter((s) => {
      const haystack = [
        s.title,
        s.description,
        s.content,
        s.category.name,
        s.author?.username || '',
        s.author?.displayName || '',
        ...(s.tags || []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }

  switch (sort) {
    case 'popular':
      enriched.sort((a, b) => (b.viewsCount + b.likesCount * 20 + b.commentsCount * 25) - (a.viewsCount + a.likesCount * 20 + a.commentsCount * 25));
      break;
    case 'liked':
      enriched.sort((a, b) => b.likesCount - a.likesCount || new Date(b.publishedAt) - new Date(a.publishedAt));
      break;
    case 'commented':
      enriched.sort((a, b) => b.commentsCount - a.commentsCount || new Date(b.publishedAt) - new Date(a.publishedAt));
      break;
    case 'recent':
    default:
      enriched.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
      break;
  }

  res.json({
    total: enriched.length,
    stories: enriched.slice(0, limit),
  });
});

// Get current user's drafts & published stories
router.get('/mine', requireAuth, (req, res) => {
  const db = getDb();
  const mine = db.stories
    .filter((s) => s.author_id === req.user.id)
    .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
    .map((s) => enrichStory(s, req.user.id));

  res.json({
    drafts: mine.filter((s) => s.status === 'draft'),
    published: mine.filter((s) => s.status === 'published'),
  });
});

// Get single story by id or slug
router.get('/:idOrSlug', optionalAuth, (req, res) => {
  const db = getDb();
  const viewerId = req.user?.id || null;
  const key = req.params.idOrSlug;
  const story = db.stories.find((s) => s.id === key || s.slug === key);

  if (!story) {
    return res.status(404).json({ error: 'Story not found.' });
  }

  if (story.status === 'draft' && story.author_id !== viewerId) {
    return res.status(404).json({ error: 'Story not found.' });
  }

  if (story.status === 'published') {
    story.views_count = (story.views_count || 0) + 1;
    saveDb();
  }

  const enriched = enrichStory(story, viewerId);
  const moreFromAuthor = db.stories
    .filter((s) => s.author_id === story.author_id && s.id !== story.id && s.status === 'published')
    .sort((a, b) => new Date(b.published_at || b.created_at) - new Date(a.published_at || a.created_at))
    .slice(0, 3)
    .map((s) => enrichStory(s, viewerId));

  res.json({ story: enriched, moreFromAuthor });
});

// Create story (draft or publish)
router.post('/', requireAuth, (req, res) => {
  const parsed = storyInputSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const db = getDb();
  const { title, description, content, categorySlug, tags, status } = parsed.data;

  const categoryExists = db.categories.some((c) => c.slug === categorySlug);
  if (!categoryExists) {
    return res.status(400).json({ error: 'Selected category does not exist.' });
  }

  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const cleanContent = sanitizeText(content, 100000);
  const story = {
    id,
    slug: slugify(title),
    author_id: req.user.id,
    title: sanitizeText(title, 140),
    description: sanitizeText(description, 320),
    content: cleanContent,
    category_slug: categorySlug,
    status,
    reading_time: calculateReadingTime(cleanContent),
    views_count: 0,
    cover_tone: pickCoverTone(categorySlug),
    published_at: status === 'published' ? now : null,
    created_at: now,
    updated_at: now,
  };

  db.stories.push(story);

  const uniqueTags = [...new Set(tags.map(normalizeTag).filter(Boolean))].slice(0, 8);
  for (const tag of uniqueTags) {
    db.storyTags.push({ story_id: id, tag });
  }

  saveDb();
  return res.status(201).json({ story: enrichStory(story, req.user.id) });
});

// Update story (owner only)
router.put('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const story = db.stories.find((s) => s.id === req.params.id);
  if (!story) {
    return res.status(404).json({ error: 'Story not found.' });
  }
  if (story.author_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only edit your own stories.' });
  }

  const parsed = storyInputSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const { title, description, content, categorySlug, tags, status } = parsed.data;
  if (!db.categories.some((c) => c.slug === categorySlug)) {
    return res.status(400).json({ error: 'Selected category does not exist.' });
  }

  const cleanContent = sanitizeText(content, 100000);
  const now = new Date().toISOString();
  story.title = sanitizeText(title, 140);
  story.description = sanitizeText(description, 320);
  story.content = cleanContent;
  story.category_slug = categorySlug;
  story.reading_time = calculateReadingTime(cleanContent);
  story.cover_tone = pickCoverTone(categorySlug);
  if (status === 'published' && !story.published_at) {
    story.published_at = now;
  }
  story.status = status;
  story.updated_at = now;

  db.storyTags = db.storyTags.filter((t) => t.story_id !== story.id);
  const uniqueTags = [...new Set(tags.map(normalizeTag).filter(Boolean))].slice(0, 8);
  for (const tag of uniqueTags) {
    db.storyTags.push({ story_id: story.id, tag });
  }

  saveDb();
  return res.json({ story: enrichStory(story, req.user.id) });
});

// Delete story (owner only)
router.delete('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const idx = db.stories.findIndex((s) => s.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Story not found.' });
  }
  if (db.stories[idx].author_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only delete your own stories.' });
  }

  const [removed] = db.stories.splice(idx, 1);
  db.storyTags = db.storyTags.filter((t) => t.story_id !== removed.id);
  db.comments = db.comments.filter((c) => c.story_id !== removed.id);
  db.likes = db.likes.filter((l) => l.story_id !== removed.id);
  db.bookmarks = db.bookmarks.filter((b) => b.story_id !== removed.id);
  saveDb();

  return res.json({ message: 'Story deleted successfully.' });
});

// Toggle like (prevents duplicates)
router.post('/:id/like', requireAuth, (req, res) => {
  const db = getDb();
  const story = db.stories.find((s) => s.id === req.params.id && s.status === 'published');
  if (!story) {
    return res.status(404).json({ error: 'Story not found.' });
  }

  const existingIdx = db.likes.findIndex(
    (l) => l.story_id === story.id && l.user_id === req.user.id
  );
  let liked;
  if (existingIdx >= 0) {
    db.likes.splice(existingIdx, 1);
    liked = false;
  } else {
    db.likes.push({
      user_id: req.user.id,
      story_id: story.id,
      created_at: new Date().toISOString(),
    });
    liked = true;
  }
  saveDb();

  const likesCount = db.likes.filter((l) => l.story_id === story.id).length;
  return res.json({ liked, likesCount });
});

// Toggle bookmark
router.post('/:id/bookmark', requireAuth, (req, res) => {
  const db = getDb();
  const story = db.stories.find((s) => s.id === req.params.id && s.status === 'published');
  if (!story) {
    return res.status(404).json({ error: 'Story not found.' });
  }

  const existingIdx = db.bookmarks.findIndex(
    (b) => b.story_id === story.id && b.user_id === req.user.id
  );
  let bookmarked;
  if (existingIdx >= 0) {
    db.bookmarks.splice(existingIdx, 1);
    bookmarked = false;
  } else {
    db.bookmarks.push({
      user_id: req.user.id,
      story_id: story.id,
      created_at: new Date().toISOString(),
    });
    bookmarked = true;
  }
  saveDb();

  return res.json({ bookmarked });
});

export default router;
