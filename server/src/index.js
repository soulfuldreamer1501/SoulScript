import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { initDb } from './db/store.js';
import authRoutes from './routes/auth.js';
import storyRoutes from './routes/stories.js';
import commentRoutes from './routes/comments.js';
import userRoutes from './routes/users.js';
import categoryRoutes from './routes/categories.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: [env.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

// Gentle rate limiting for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a moment and try again.' },
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'SoulScript API', driver: env.dbDriver });
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/stories', storyRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/users', userRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

async function start() {
  await initDb();
  app.listen(env.port, () => {
    console.log(`SoulScript API listening on http://localhost:${env.port} (${env.nodeEnv}, db=${env.dbDriver})`);
  });
}

start().catch((err) => {
  console.error('Failed to start SoulScript API:', err.message);
  process.exit(1);
});
