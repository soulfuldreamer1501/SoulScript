export function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

export function timeAgo(iso) {
  if (!iso) return '';
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(iso);
}

export function estimateReadingTime(text = '') {
  const words = String(text).trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function getInitials(name = '') {
  return String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'S';
}

const AVATAR_PALETTES = [
  'bg-[#C25E3A] text-white',
  'bg-[#2F5249] text-white',
  'bg-[#5B4B8A] text-white',
  'bg-[#355070] text-white',
  'bg-[#B84A62] text-white',
  'bg-[#8A6240] text-white',
  'bg-[#2B6777] text-white',
];

export function avatarColorClass(seed = '') {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 100000;
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}

export function renderStoryParagraphs(text = '') {
  return String(text)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function formatCount(num = 0) {
  if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(num);
}

/**
 * Computes a teaser preview for signed-out readers:
 * - 3+ paragraphs: shows 1st and 2nd paragraphs in full, locks from 3rd paragraph.
 * - 2 paragraphs: shows 1st paragraph in full, locks the 2nd paragraph.
 * - 1 paragraph: shows ~45%-55% of its words as a teaser, locks the rest.
 */
export function getGuestStoryPreview(content = '') {
  const paragraphs = renderStoryParagraphs(content);
  if (paragraphs.length === 0) {
    return { visibleParagraphs: [], teaserBlurText: '', isLocked: false };
  }

  if (paragraphs.length >= 3) {
    return {
      visibleParagraphs: paragraphs.slice(0, 2),
      teaserBlurText: paragraphs.slice(2, 4).join('\n\n'),
      isLocked: true,
    };
  }

  if (paragraphs.length === 2) {
    return {
      visibleParagraphs: paragraphs.slice(0, 1),
      teaserBlurText: paragraphs[1],
      isLocked: true,
    };
  }

  // Single paragraph: split by word count based on length
  const words = paragraphs[0].split(/\s+/).filter(Boolean);
  if (words.length <= 12) {
    return {
      visibleParagraphs: [paragraphs[0]],
      teaserBlurText: '',
      isLocked: true,
    };
  }

  const ratio = paragraphs[0].length > 240 ? 0.45 : 0.55;
  const splitIndex = Math.max(8, Math.floor(words.length * ratio));
  return {
    visibleParagraphs: [`${words.slice(0, splitIndex).join(' ')}…`],
    teaserBlurText: words.slice(splitIndex).join(' '),
    isLocked: true,
  };
}
