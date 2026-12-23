import { Router } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { getDb, saveDb } from '../db/store.js';
import { requireAuth } from '../middleware/auth.js';
import { publicUser, sanitizeText } from '../utils/helpers.js';

const router = Router();

const commentSchema = z.object({
  body: z.string().trim().min(1, 'Write a comment before posting.').max(1500, 'Comment is too long (max 1500 characters).'),
  parentId: z.string().trim().nullable().optional(),
});

function formatComment(comment, db) {
  const author = db.users.find((u) => u.id === comment.author_id);
  return {
    id: comment.id,
    storyId: comment.story_id,
    parentId: comment.parent_id,
    body: comment.body,
    author: publicUser(author),
    createdAt: comment.created_at,
    updatedAt: comment.updated_at,
    replies: [],
  };
}

// Get nested comments for a story
router.get('/story/:storyId', (req, res) => {
  const db = getDb();
  const rawComments = db.comments
    .filter((c) => c.story_id === req.params.storyId)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

  const map = new Map();
  const roots = [];

  for (const c of rawComments) {
    map.set(c.id, formatComment(c, db));
  }

  for (const c of rawComments) {
    const formatted = map.get(c.id);
    if (c.parent_id && map.has(c.parent_id)) {
      map.get(c.parent_id).replies.push(formatted);
    } else {
      roots.push(formatted);
    }
  }

  res.json({
    total: rawComments.length,
    comments: roots,
  });
});

// Post a comment or reply
router.post('/story/:storyId', requireAuth, (req, res) => {
  const db = getDb();
  const story = db.stories.find((s) => s.id === req.params.storyId && s.status === 'published');
  if (!story) {
    return res.status(404).json({ error: 'Story not found.' });
  }

  const parsed = commentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }

  const { body, parentId } = parsed.data;
  if (parentId) {
    const parent = db.comments.find((c) => c.id === parentId && c.story_id === story.id);
    if (!parent) {
      return res.status(404).json({ error: 'Parent comment not found.' });
    }
  }

  const now = new Date().toISOString();
  const comment = {
    id: crypto.randomUUID(),
    story_id: story.id,
    author_id: req.user.id,
    parent_id: parentId || null,
    body: sanitizeText(body, 1500),
    created_at: now,
    updated_at: now,
  };
  db.comments.push(comment);
  saveDb();

  return res.status(201).json({
    comment: formatComment(comment, db),
    total: db.comments.filter((c) => c.story_id === story.id).length,
  });
});

// Delete a comment (owner only; removes its replies too)
router.delete('/:id', requireAuth, (req, res) => {
  const db = getDb();
  const target = db.comments.find((c) => c.id === req.params.id);
  if (!target) {
    return res.status(404).json({ error: 'Comment not found.' });
  }
  if (target.author_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only delete your own comments.' });
  }

  const toDelete = new Set([target.id]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const c of db.comments) {
      if (c.parent_id && toDelete.has(c.parent_id) && !toDelete.has(c.id)) {
        toDelete.add(c.id);
        changed = true;
      }
    }
  }

  db.comments = db.comments.filter((c) => !toDelete.has(c.id));
  saveDb();

  return res.json({
    message: 'Comment deleted.',
    total: db.comments.filter((c) => c.story_id === target.story_id).length,
  });
});

export default router;
