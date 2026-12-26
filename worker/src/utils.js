import { SignJWT, jwtVerify } from 'jose';

const encoder = new TextEncoder();

export async function signJwt(user, env) {
  const secret = encoder.encode(env.JWT_SECRET);
  return new SignJWT({ sub: user.id, username: user.username })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(env.JWT_EXPIRES_IN || '7d')
    .sign(secret);
}

export async function verifyJwt(token, env) {
  const secret = encoder.encode(env.JWT_SECRET);
  const { payload } = await jwtVerify(token, secret);
  return payload;
}

export async function sha256Hex(value) {
  const buf = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function randomHex(bytes = 24) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return [...arr].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function calculateReadingTime(text = '') {
  const words = String(text).trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function slugify(text = '') {
  const base =
    String(text)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 64) || 'story';
  return `${base}-${randomHex(3)}`;
}

export function normalizeTag(tag = '') {
  return String(tag)
    .toLowerCase()
    .trim()
    .replace(/^#/, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 32);
}

export function sanitizeText(value = '', maxLen = null) {
  const cleaned = String(value).replace(/\0/g, '').trim();
  return typeof maxLen === 'number' && Number.isFinite(maxLen) ? cleaned.slice(0, maxLen) : cleaned;
}

export function pickCoverTone(categorySlug = '') {
  const map = {
    romance: 'rose',
    horror: 'plum',
    mystery: 'indigo',
    thriller: 'crimson',
    'science-fiction': 'teal',
    fantasy: 'violet',
    adventure: 'ochre',
    comedy: 'gold',
    'personal-experiences': 'sage',
    motivation: 'amber',
    poetry: 'lavender',
    'life-stories': 'forest',
    others: 'stone',
  };
  return map[categorySlug] || 'amber';
}

export function isValidAvatarUrl(url) {
  if (!url) return true;
  if (typeof url !== 'string' || url.length > 500) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    displayName: user.display_name,
    avatarUrl: user.avatar_url || '',
    bio: user.bio || '',
    provider: user.provider || 'local',
    likesPublic: Boolean(user.likes_public),
    bookmarksPublic: Boolean(user.bookmarks_public),
    createdAt: user.created_at,
  };
}

export function privateUser(user) {
  if (!user) return null;
  return {
    ...publicUser(user),
    email: user.email,
  };
}

export function base64ToUint8Array(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}
