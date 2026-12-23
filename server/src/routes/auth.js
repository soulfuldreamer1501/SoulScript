import { Router } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { getDb, saveDb } from '../db/store.js';
import { getSupabase, isSupabaseEnabled } from '../db/supabaseClient.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { hashToken, privateUser } from '../utils/helpers.js';

const router = Router();

const signupSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters.')
    .max(24, 'Username must be at most 24 characters.')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores.'),
  email: z.string().trim().email('Please enter a valid email address.').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128, 'Password is too long.'),
  displayName: z.string().trim().min(1).max(60).optional(),
});

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Enter your username or email.'),
  password: z.string().min(1, 'Enter your password.'),
});

const googleSchema = z.object({
  accessToken: z.string().trim().min(10, 'Missing Google authentication token.').optional(),
});

const forgotSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').toLowerCase(),
});

const resetSchema = z.object({
  token: z.string().trim().min(10, 'Invalid reset token.'),
  password: z.string().min(8, 'New password must be at least 8 characters.').max(128),
});

router.post('/signup', async (req, res, next) => {
  try {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const { username, email, password, displayName } = parsed.data;
    const db = getDb();

    if (db.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
      return res.status(409).json({ error: 'That username is already taken. Try another one.' });
    }
    if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      return res.status(409).json({ error: 'An account with that email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const now = new Date().toISOString();
    const user = {
      id: crypto.randomUUID(),
      username,
      email,
      password_hash: passwordHash,
      display_name: displayName || username,
      avatar_url: '',
      bio: '',
      provider: 'local',
      likes_public: false,
      bookmarks_public: false,
      created_at: now,
      updated_at: now,
    };

    db.users.push(user);
    saveDb();

    const token = signToken(user);
    return res.status(201).json({ token, user: privateUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const { identifier, password } = parsed.data;
    const needle = identifier.toLowerCase();
    const db = getDb();

    const user = db.users.find(
      (u) => u.username.toLowerCase() === needle || u.email.toLowerCase() === needle
    );

    if (!user || !user.password_hash) {
      return res.status(401).json({ error: 'Invalid username/email or password.' });
    }

    const matches = await bcrypt.compare(password, user.password_hash);
    if (!matches) {
      return res.status(401).json({ error: 'Invalid username/email or password.' });
    }

    const token = signToken(user);
    return res.json({ token, user: privateUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/google', async (req, res, next) => {
  try {
    const parsed = googleSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid Google sign-in request.' });
    }

    let email = null;
    let displayName = null;
    let avatarUrl = '';

    // Production / Supabase mode: strictly verify the Supabase access token
    if (isSupabaseEnabled()) {
      const accessToken = parsed.data.accessToken;
      if (!accessToken) {
        return res.status(401).json({ error: 'Google verification token is required.' });
      }
      const supabase = getSupabase();
      const { data: authData, error: authError } = await supabase.auth.getUser(accessToken);
      if (authError || !authData?.user?.email) {
        return res.status(401).json({ error: 'Invalid or expired Google session. Please try again.' });
      }
      email = authData.user.email.toLowerCase();
      const meta = authData.user.user_metadata || {};
      displayName = meta.full_name || meta.name || email.split('@')[0];
      avatarUrl = meta.avatar_url || meta.picture || '';
    } else {
      // Local dev fallback when DB_DRIVER=local
      email = 'reader.google@soulscript.demo';
      displayName = 'Google Reader';
    }

    const db = getDb();
    let user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      const baseUsername = email
        .split('@')[0]
        .replace(/[^a-zA-Z0-9_]/g, '_')
        .slice(0, 18) || 'writer';
      let username = baseUsername;
      let counter = 1;
      while (db.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
        username = `${baseUsername.slice(0, 18)}_${counter++}`;
      }
      const now = new Date().toISOString();
      user = {
        id: crypto.randomUUID(),
        username,
        email,
        password_hash: null,
        display_name: displayName,
        avatar_url: avatarUrl,
        bio: 'Storyteller exploring SoulScript via Google.',
        provider: 'google',
        likes_public: false,
        bookmarks_public: false,
        created_at: now,
        updated_at: now,
      };
      db.users.push(user);
      saveDb();
    } else if (avatarUrl && !user.avatar_url) {
      user.avatar_url = avatarUrl;
      user.updated_at = new Date().toISOString();
      saveDb();
    }

    const token = signToken(user);
    return res.json({ token, user: privateUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password', (req, res, next) => {
  try {
    const parsed = forgotSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const { email } = parsed.data;
    const db = getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());

    let devResetToken = null;
    if (user) {
      const rawToken = crypto.randomBytes(24).toString('hex');
      user.reset_token_hash = hashToken(rawToken);
      user.reset_token_expires_at = new Date(Date.now() + 30 * 60 * 1000).toISOString();
      user.updated_at = new Date().toISOString();
      saveDb();
      // In production, email this link instead of returning the token in the response.
      if (process.env.NODE_ENV !== 'production') {
        devResetToken = rawToken;
      }
    }

    return res.json({
      message: 'If an account matches that email, we prepared a password reset link.',
      ...(devResetToken ? { devResetToken } : {}),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    const parsed = resetSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0].message });
    }
    const { token, password } = parsed.data;
    const hashed = hashToken(token);
    const db = getDb();

    const user = db.users.find(
      (u) =>
        u.reset_token_hash === hashed &&
        u.reset_token_expires_at &&
        new Date(u.reset_token_expires_at).getTime() > Date.now()
    );

    if (!user) {
      return res.status(400).json({ error: 'This reset link is invalid or has expired.' });
    }

    user.password_hash = await bcrypt.hash(password, 10);
    user.reset_token_hash = null;
    user.reset_token_expires_at = null;
    user.updated_at = new Date().toISOString();
    saveDb();

    return res.json({ message: 'Password updated! You can now sign in with your new password.' });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  return res.json({ user: privateUser(req.user) });
});

router.post('/logout', (_req, res) => {
  return res.json({ message: 'Signed out successfully.' });
});

export default router;
