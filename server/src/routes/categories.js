import { Router } from 'express';
import { getDb } from '../db/store.js';

const router = Router();

router.get('/', (_req, res) => {
  const db = getDb();
  const categories = db.categories.map((cat) => ({
    ...cat,
    storiesCount: db.stories.filter(
      (s) => s.status === 'published' && s.category_slug === cat.slug
    ).length,
  }));
  res.json({ categories });
});

export default router;
