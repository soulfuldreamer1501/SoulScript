/**
 * SoulScript Story Templates Studio
 * 8 handcrafted, atmospheric page templates & 13 curated reading/calligraphy fonts.
 */

export const STORY_TEMPLATES = [
  {
    id: 'ancient-page',
    name: 'Ancient Scroll',
    tagline: 'Aged parchment, wax seal & sepia filigree',
    mood: 'Mythic · Timeless',
    className: 'tpl-ancient-page',
    recommendedFont: 'eb-garamond',
    isDark: false,
    accentHex: '#7c3f1c',
    mutedTextClass: 'text-[#6e4b2e]',
    dividerClass: 'border-[#b58d58]/50',
    badgeClass: 'bg-[#7c3f1c]/12 text-[#6e3516] border border-[#7c3f1c]/25',
    ornament: 'scroll',
    swatchStyle: {
      background: 'linear-gradient(145deg, #f3e4c3 0%, #d9bc88 100%)',
      borderColor: '#b58d58',
    },
  },
  {
    id: 'leaf',
    name: 'Botanical Leaf',
    tagline: 'Pressed sage paper with delicate fern veins',
    mood: 'Organic · Serene',
    className: 'tpl-leaf',
    recommendedFont: 'cormorant',
    isDark: false,
    accentHex: '#2d6a4f',
    mutedTextClass: 'text-[#39624f]',
    dividerClass: 'border-[#2d6a4f]/25',
    badgeClass: 'bg-[#2d6a4f]/12 text-[#1e4d38] border border-[#2d6a4f]/25',
    ornament: 'leaf',
    swatchStyle: {
      background: 'linear-gradient(145deg, #eef6ea 0%, #c6e0c2 100%)',
      borderColor: '#88b38c',
    },
  },
  {
    id: 'page',
    name: 'Crisp Folio',
    tagline: 'Classic cotton book page with spine shadow',
    mood: 'Literary · Clean',
    className: 'tpl-page',
    recommendedFont: 'source-serif',
    isDark: false,
    accentHex: '#a64b2a',
    mutedTextClass: 'text-[#6b6259]',
    dividerClass: 'border-[#ddd3c4]',
    badgeClass: 'bg-[#a64b2a]/10 text-[#964022] border border-[#a64b2a]/20',
    ornament: 'folio',
    swatchStyle: {
      background: 'linear-gradient(145deg, #fffdf9 0%, #f1ebe0 100%)',
      borderColor: '#d9cfc0',
    },
  },
  {
    id: 'starlit',
    name: 'Starlit Nocturne',
    tagline: 'Midnight sky dotted with golden constellations',
    mood: 'Dreamy · Celestial',
    className: 'tpl-starlit',
    recommendedFont: 'cinzel',
    isDark: true,
    accentHex: '#e9c46a',
    mutedTextClass: 'text-[#b7c0d9]',
    dividerClass: 'border-[#e9c46a]/30',
    badgeClass: 'bg-[#e9c46a]/15 text-[#f2d68a] border border-[#e9c46a]/35',
    ornament: 'stars',
    swatchStyle: {
      background: 'linear-gradient(145deg, #0b1122 0%, #1d284d 100%)',
      borderColor: '#e9c46a',
    },
  },
  {
    id: 'sakura',
    name: 'Pressed Sakura',
    tagline: 'Blush washi paper with floating cherry petals',
    mood: 'Poetic · Tender',
    className: 'tpl-sakura',
    recommendedFont: 'dancing-script',
    isDark: false,
    accentHex: '#b84a62',
    mutedTextClass: 'text-[#7e4e5c]',
    dividerClass: 'border-[#d9a3b1]/60',
    badgeClass: 'bg-[#b84a62]/12 text-[#9a354d] border border-[#b84a62]/25',
    ornament: 'sakura',
    swatchStyle: {
      background: 'linear-gradient(145deg, #fff8f9 0%, #f4d3dc 100%)',
      borderColor: '#dfa7b5',
    },
  },
  {
    id: 'typewriter',
    name: 'Typewriter Dispatch',
    tagline: 'Vintage airmail dossier with ruled ink lines',
    mood: 'Nostalgic · Crisp',
    className: 'tpl-typewriter',
    recommendedFont: 'courier-prime',
    isDark: false,
    accentHex: '#9b2c2c',
    mutedTextClass: 'text-[#5b554e]',
    dividerClass: 'border-[#9b2c2c]/30',
    badgeClass: 'bg-[#9b2c2c]/10 text-[#862323] border border-[#9b2c2c]/25',
    ornament: 'typewriter',
    swatchStyle: {
      background: 'linear-gradient(145deg, #f8f5ee 0%, #e7e0d2 100%)',
      borderColor: '#bfb5a3',
    },
  },
  {
    id: 'royal',
    name: 'Gilded Royal Letter',
    tagline: 'Alabaster cardstock with double gold filigree',
    mood: 'Opulent · Formal',
    className: 'tpl-royal',
    recommendedFont: 'playfair',
    isDark: false,
    accentHex: '#9c7a2f',
    mutedTextClass: 'text-[#6c5258]',
    dividerClass: 'border-[#c5a04d]/50',
    badgeClass: 'bg-[#c5a04d]/15 text-[#7f5e1c] border border-[#c5a04d]/40',
    ornament: 'royal',
    swatchStyle: {
      background: 'linear-gradient(145deg, #fffdf9 0%, #ede0c6 100%)',
      borderColor: '#c5a04d',
    },
  },
  {
    id: 'raindrop',
    name: 'Rainy Windowpane',
    tagline: 'Misty slate glass with soft diagonal rainfall',
    mood: 'Moody · Reflective',
    className: 'tpl-raindrop',
    recommendedFont: 'lora',
    isDark: true,
    accentHex: '#7ec4cf',
    mutedTextClass: 'text-[#a6c4cf]',
    dividerClass: 'border-[#7ec4cf]/30',
    badgeClass: 'bg-[#7ec4cf]/15 text-[#a7dce5] border border-[#7ec4cf]/30',
    ornament: 'rain',
    swatchStyle: {
      background: 'linear-gradient(145deg, #1b2833 0%, #2a4354 100%)',
      borderColor: '#7ec4cf',
    },
  },
];

export const STORY_FONTS = [
  {
    id: 'source-serif',
    name: 'Source Serif',
    category: 'Editorial Serif',
    family: '"Source Serif 4", Georgia, serif',
    sample: 'Quiet words echo longest.',
    lineHeightBoost: 1,
  },
  {
    id: 'newsreader',
    name: 'Newsreader',
    category: 'Literary Serif',
    family: '"Newsreader", Georgia, serif',
    sample: 'Chapters kept by candlelight.',
    lineHeightBoost: 1,
  },
  {
    id: 'playfair',
    name: 'Playfair Display',
    category: 'Classic Elegance',
    family: '"Playfair Display", Georgia, serif',
    sample: 'Letters sealed in warm gold.',
    lineHeightBoost: 1.02,
  },
  {
    id: 'cormorant',
    name: 'Cormorant Garamond',
    category: 'Poetry Serif',
    family: '"Cormorant Garamond", Georgia, serif',
    sample: 'Soft petals on old paper.',
    lineHeightBoost: 1.04,
  },
  {
    id: 'eb-garamond',
    name: 'EB Garamond',
    category: 'Old-World Book',
    family: '"EB Garamond", Georgia, serif',
    sample: 'Ink remembered across centuries.',
    lineHeightBoost: 1.04,
  },
  {
    id: 'lora',
    name: 'Lora',
    category: 'Warm Narrative',
    family: '"Lora", Georgia, serif',
    sample: 'Rain tapping on the glass.',
    lineHeightBoost: 1.02,
  },
  {
    id: 'cinzel',
    name: 'Cinzel',
    category: 'Ancient Carved',
    family: '"Cinzel", Georgia, serif',
    sample: 'Carved Beneath The Stars',
    lineHeightBoost: 1.08,
  },
  {
    id: 'great-vibes',
    name: 'Great Vibes',
    category: 'Calligraphy',
    family: '"Great Vibes", cursive',
    sample: 'Whispers of the heart',
    lineHeightBoost: 1.18,
  },
  {
    id: 'dancing-script',
    name: 'Dancing Script',
    category: 'Handwritten Script',
    family: '"Dancing Script", cursive',
    sample: 'Written in golden dusk',
    lineHeightBoost: 1.12,
  },
  {
    id: 'caveat',
    name: 'Caveat',
    category: 'Personal Journal',
    family: '"Caveat", cursive',
    sample: 'Notes from a wandering soul',
    lineHeightBoost: 1.1,
  },
  {
    id: 'kalam',
    name: 'Kalam',
    category: 'Ink Pen Diary',
    family: '"Kalam", cursive',
    sample: 'Stories folded inside leaves',
    lineHeightBoost: 1.08,
  },
  {
    id: 'courier-prime',
    name: 'Courier Prime',
    category: 'Vintage Typewriter',
    family: '"Courier Prime", "Courier New", monospace',
    sample: 'DISPATCH NO. 042 — MIDNIGHT',
    lineHeightBoost: 1.02,
  },
  {
    id: 'jakarta',
    name: 'Plus Jakarta Sans',
    category: 'Modern Clean',
    family: '"Plus Jakarta Sans", system-ui, sans-serif',
    sample: 'Crisp, calm, contemporary prose.',
    lineHeightBoost: 1,
  },
];

export const FONT_SIZE_PRESETS = [
  { id: 'sm', label: 'S', px: 16 },
  { id: 'md', label: 'M', px: 19 },
  { id: 'lg', label: 'L', px: 22 },
  { id: 'xl', label: 'XL', px: 26 },
];

export const FONT_SIZE_OPTIONS = [12, 14, 15, 16, 17, 18, 19, 20, 22, 24, 26, 28, 30, 32, 36, 40, 44, 48];

export function resolveFontSizePx(value, fallback = 19) {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 10 && value <= 72) {
    return value;
  }
  const asNum = Number(value);
  if (Number.isFinite(asNum) && asNum >= 10 && asNum <= 72) {
    return asNum;
  }
  const preset = FONT_SIZE_PRESETS.find((p) => p.id === value);
  return preset ? preset.px : fallback;
}

export const PAGE_SHAPES = [
  {
    id: 'rect',
    name: 'Classic',
    tagline: 'Clean standard sheet',
    className: 'shape-rect',
    previewStyle: { borderRadius: '8px' },
  },
  {
    id: 'leaf-shape',
    name: 'Leaf',
    tagline: 'Organic curved leaf silhouette',
    className: 'shape-leaf',
    previewStyle: { borderRadius: '20px 3px 20px 3px' },
  },
  {
    id: 'book-shape',
    name: 'Book Page',
    tagline: 'Bound spine & layered pages',
    className: 'shape-book',
    previewStyle: {
      borderRadius: '3px 14px 14px 3px',
      borderLeftWidth: '4px',
    },
  },
  {
    id: 'scroll-shape',
    name: 'Historical Scroll',
    tagline: 'Rolled antique manuscript rods',
    className: 'shape-scroll',
    previewStyle: { borderRadius: '4px' },
  },
  {
    id: 'arch-shape',
    name: 'Cathedral Arch',
    tagline: 'Storybook arched window top',
    className: 'shape-arch',
    previewStyle: { borderRadius: '26px 26px 4px 4px' },
  },
  {
    id: 'ticket-shape',
    name: 'Notched Folio',
    tagline: 'Vintage cut-corner manuscript',
    className: 'shape-ticket',
    previewStyle: {
      clipPath: 'polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px), 0 8px)',
    },
  },
];

export function getShapeById(id) {
  return PAGE_SHAPES.find((s) => s.id === id) || PAGE_SHAPES[0];
}

export const DEFAULT_SAMPLE_STORY = {
  id: 'sample-lantern',
  slug: '',
  title: 'The Letter Pressed Inside an Autumn Leaf',
  description:
    'A quiet tale about forgotten letters, rainy afternoons, and the stories paper refuses to let go.',
  author: {
    displayName: 'SoulScript Anthology',
    username: 'soulscript',
  },
  category: {
    name: 'Short Story',
    slug: 'short-stories',
  },
  readingTime: 2,
  publishedAt: new Date().toISOString(),
  tags: ['letters', 'autumn', 'poetry'],
  content: `Between pages eighty-four and eighty-five of my grandmother’s oldest dictionary, I found a leaf that had forgotten how to crumble. Its veins looked like a tiny river map drawn in faded amber ink, and folded beneath it was a single sheet of paper scented faintly of rain and cedarwood.

"If you are reading this on an ordinary evening," the handwriting began, "stop the kettle before it whistles too loudly. Open the window just enough to hear the trees negotiate with the wind."

I did as she asked. The city below quieted into a hush of distant headlights and warm kitchen lamps. Suddenly, the hurried checklist of the week felt very small beside a stranger’s kindness preserved across forty winters.

Every story we keep is a lantern handed forward. Sometimes it glows on crisp book paper, sometimes on aged parchment, and sometimes—if you are lucky—inside the delicate shape of a pressed leaf waiting patiently for the right reader to turn the page.`,
};

export function getTemplateById(id) {
  return STORY_TEMPLATES.find((t) => t.id === id) || STORY_TEMPLATES[0];
}

export function getFontById(id) {
  return STORY_FONTS.find((f) => f.id === id) || STORY_FONTS[0];
}

const STORY_STYLES_KEY = 'soulscript_story_styles_v1';

export function saveStoryStyle(keys, { templateId, fontId, fontSizeId, shapeId }) {
  try {
    const raw = localStorage.getItem(STORY_STYLES_KEY);
    const map = raw ? JSON.parse(raw) : {};
    const entry = {
      templateId: templateId || 'default',
      fontId: fontId || 'source-serif',
      fontSizeId: fontSizeId || 'md',
      shapeId: shapeId || 'rect',
    };
    keys.filter(Boolean).forEach((k) => {
      map[k] = entry;
    });
    localStorage.setItem(STORY_STYLES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export function getStoryStyle(story) {
  if (!story) return null;
  if (story.templateId && story.templateId !== 'default') {
    return {
      templateId: story.templateId,
      fontId: story.fontId || getTemplateById(story.templateId).recommendedFont,
      fontSizeId: story.fontSizeId || 'md',
      shapeId: story.shapeId || 'rect',
    };
  }
  try {
    const raw = localStorage.getItem(STORY_STYLES_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw);
    return map[story.id] || (story.slug ? map[story.slug] : null) || null;
  } catch {
    return null;
  }
}
