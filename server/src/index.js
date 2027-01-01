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
import grammarRoutes from './routes/grammar.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

app.use(helmet());
const allowedOrigins = env.clientUrl
  .split(',')
  .map((u) => u.trim().replace(/\/+$/, ''))
  .filter(Boolean)
  .concat([
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'https://localhost',
    'http://localhost',
    'capacitor://localhost',
  ]);

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests with no origin (curl, mobile apps, health checks)
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(cleanOrigin)) {
        return callback(null, true);
      }
      console.warn(`[CORS blocked] origin=${origin} allowed=${allowedOrigins.join(',')}`);
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));

// Collapse accidental duplicate leading slashes (e.g. //api/... -> /api/...)
app.use((req, _res, next) => {
  if (req.url.startsWith('//')) {
    req.url = req.url.replace(/^\/{2,}/, '/');
  }
  next();
});

// Gentle rate limiting for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a moment and try again.' },
});

const grammarLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many grammar checks. Please wait a moment and try again.' },
});

const healthHandler = (_req, res) => {
  res.status(200).json({ status: 'online', service: 'SoulScript API', driver: env.dbDriver });
};

app.get('/health', healthHandler);
app.get('/api/health', healthHandler);

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/stories', storyRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/users', userRoutes);
app.use('/api/grammar', grammarLimiter, grammarRoutes);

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
