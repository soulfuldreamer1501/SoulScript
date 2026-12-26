import crypto from 'crypto';

export function calculateReadingTime(text = '') {
  const words = String(text)
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function slugify(text = '') {
  const base = String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 64) || 'story';
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base}-${suffix}`;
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

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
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
  if (typeof url !== 'string') return false;
  if (url.length > 500) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
