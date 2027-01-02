import React, { useEffect, useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  Type,
  Palette,
  AlignLeft,
  AlignCenter,
  AlignJustify,
  Maximize2,
  X,
  Printer,
  Copy,
  Check,
  BookOpen,
  PenLine,
  Wand2,
  ExternalLink,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StoryTemplateCanvas from '../components/StoryTemplateCanvas';
import {
  STORY_TEMPLATES,
  STORY_FONTS,
  FONT_SIZE_OPTIONS,
  PAGE_SHAPES,
  DEFAULT_SAMPLE_STORY,
  getTemplateById,
  getFontById,
  getShapeById,
  resolveFontSizePx,
} from '../lib/storyTemplates';

const PREFS_KEY = 'soulscript_template_prefs_v1';

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function TemplatesPage() {
  const [searchParams] = useSearchParams();
  const initialSlug = searchParams.get('story');
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const saved = useMemo(() => loadPrefs(), []);

  const [stories, setStories] = useState([]);
  const [loadingStories, setLoadingStories] = useState(true);
  const [selectedStoryId, setSelectedStoryId] = useState(DEFAULT_SAMPLE_STORY.id);

  // Mode: 'story' (pick a SoulScript story) | 'custom' (write/paste own text)
  const [sourceMode, setSourceMode] = useState('story');
  const [customTitle, setCustomTitle] = useState('Midnight Notes on Folded Paper');
  const [customDescription, setCustomDescription] = useState(
    'A personal piece crafted inside the SoulScript Templates Studio.'
  );
  const [customAuthor, setCustomAuthor] = useState('You');
  const [customContent, setCustomContent] = useState(
    `Write or paste your own poem, letter, or story right here.\n\nSwitch between the 8 handcrafted templates — from Ancient Scroll to Botanical Leaf and Starlit Nocturne — and pair it with any of our 13 curated fonts.`
  );

  // Styling Controls
  const [templateId, setTemplateId] = useState(saved?.templateId || 'ancient-page');
  const [fontId, setFontId] = useState(saved?.fontId || 'eb-garamond');
  const [fontSizeId, setFontSizeId] = useState(() => resolveFontSizePx(saved?.fontSizeId, 19));
  const [shapeId, setShapeId] = useState(saved?.shapeId || 'rect');
  const [textAlign, setTextAlign] = useState(saved?.textAlign || 'left');
  const [dropCap, setDropCap] = useState(saved?.dropCap ?? true);
  const [lineHeight, setLineHeight] = useState(saved?.lineHeight || 1.85);
  const [activeTab, setActiveTab] = useState('templates'); // 'templates' | 'fonts' | 'style'

  // UI state
  const [fullscreen, setFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);

  // Persist user preferences
  useEffect(() => {
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({ templateId, fontId, fontSizeId, shapeId, textAlign, dropCap, lineHeight })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [templateId, fontId, fontSizeId, shapeId, textAlign, dropCap, lineHeight]);

  // Fetch published stories from SoulScript API
  useEffect(() => {
    let active = true;
    async function load() {
      setLoadingStories(true);
      try {
        const res = await api.stories({ limit: 24 });
        const list = res?.stories || [];
        if (!active) return;

        let targetList = list;
        if (initialSlug) {
          const existing = list.find((s) => s.slug === initialSlug);
          if (existing) {
            setSelectedStoryId(existing.id);
          } else {
            try {
              const single = await api.story(initialSlug);
              if (active && single?.story) {
                targetList = [single.story, ...list];
                setSelectedStoryId(single.story.id);
              }
            } catch {
              // Fall back to first available story
            }
          }
        } else if (list.length > 0) {
          setSelectedStoryId(list[0].id);
        }

        setStories(targetList);
      } catch {
        if (active) setStories([]);
      } finally {
        if (active) setLoadingStories(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [initialSlug]);

  // Close fullscreen on Escape
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen]);

  const template = getTemplateById(templateId);
  const font = getFontById(fontId);
  const fontSizePx = resolveFontSizePx(fontSizeId, 19);

  const activeStory = useMemo(() => {
    if (sourceMode === 'custom') {
      return {
        id: 'custom',
        slug: '',
        title: customTitle || 'Untitled Piece',
        description: customDescription,
        author: { displayName: customAuthor || 'Writer', username: '' },
        category: { name: 'Custom Draft', slug: 'custom' },
        readingTime: Math.max(1, Math.ceil((customContent.trim().split(/\s+/).filter(Boolean).length || 1) / 200)),
        publishedAt: new Date().toISOString(),
        content: customContent,
      };
    }
    if (selectedStoryId === DEFAULT_SAMPLE_STORY.id) return DEFAULT_SAMPLE_STORY;
    return stories.find((s) => s.id === selectedStoryId) || stories[0] || DEFAULT_SAMPLE_STORY;
  }, [sourceMode, customTitle, customDescription, customAuthor, customContent, selectedStoryId, stories]);

  const handleSelectTemplate = (tpl) => {
    setTemplateId(tpl.id);
  };

  const handleMatchFont = () => {
    setFontId(template.recommendedFont);
    showToast(`Paired with ${getFontById(template.recommendedFont).name}.`, 'success');
  };

  const handleSurpriseMe = () => {
    const randTpl = STORY_TEMPLATES[Math.floor(Math.random() * STORY_TEMPLATES.length)];
    const randFont = STORY_FONTS[Math.floor(Math.random() * STORY_FONTS.length)];
    setTemplateId(randTpl.id);
    setFontId(randFont.id);
    showToast(`${randTpl.name} × ${randFont.name}`, 'info');
  };

  const handleCopyText = async () => {
    const text = `${activeStory.title}\nby ${activeStory.author?.displayName || 'Anonymous'}\n\n${activeStory.content}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      showToast('Story text copied!', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Could not copy automatically.', 'error');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const showcaseStories = stories.slice(0, 6);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-12">
      {/* Studio Hero Header */}
      <section className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-accent mb-3">
            <Sparkles className="h-3.5 w-3.5" />
            Templates Studio · 8 Pages · 13 Fonts
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-ink leading-[1.1]">
            Give every story a soul&nbsp;&amp;&nbsp;a surface.
          </h1>
          <p className="mt-3 text-sm sm:text-base text-muted leading-relaxed">
            Read real SoulScript stories — or your own words — on aged ancient scrolls, pressed
            botanical leaves, starlit pages, gilded royal letters, and more. Pair any page with
            13 expressive literary &amp; calligraphy fonts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSurpriseMe}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2.5 text-xs font-semibold text-ink hover:border-accent hover:text-accent transition-colors shadow-sm"
          >
            <Wand2 className="h-3.5 w-3.5 text-accent" />
            Surprise Combination
          </button>
          <button
            type="button"
            onClick={() => setFullscreen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-xs font-semibold text-paper hover:bg-accent hover:text-white transition-colors shadow-sm"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            Focus Reader
          </button>
        </div>
      </section>

      {/* Main Studio Split: Controls Panel (Left) + Live Template Canvas (Right) */}
      <section className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Left Studio Controls */}
        <aside className="no-print lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          {/* Source Toggle: SoulScript Story vs Custom Text */}
          <div className="rounded-3xl border border-line bg-surface p-5 shadow-card space-y-4">
            <div className="grid grid-cols-2 gap-1.5 rounded-full bg-elevated p-1">
              <button
                type="button"
                onClick={() => setSourceMode('story')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition-all ${
                  sourceMode === 'story'
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                SoulScript Story
              </button>
              <button
                type="button"
                onClick={() => setSourceMode('custom')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold transition-all ${
                  sourceMode === 'custom'
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <PenLine className="h-3.5 w-3.5" />
                Custom Text
              </button>
            </div>

            {sourceMode === 'story' ? (
              <div className="space-y-2.5">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Choose a Story
                </label>
                <select
                  value={activeStory.id}
                  onChange={(e) => setSelectedStoryId(e.target.value)}
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  {stories.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title} — @{s.author?.username}
                    </option>
                  ))}
                  <option value={DEFAULT_SAMPLE_STORY.id}>
                    Sample: {DEFAULT_SAMPLE_STORY.title}
                  </option>
                </select>
                {loadingStories && (
                  <p className="text-[11px] text-muted">Loading published stories…</p>
                )}
                {!loadingStories && stories.length === 0 && (
                  <p className="text-[11px] text-muted">
                    Showing a curated sample story. Publish stories to see them appear here!
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="Story or poem title"
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                />
                <input
                  type="text"
                  value={customAuthor}
                  onChange={(e) => setCustomAuthor(e.target.value)}
                  placeholder="Author name"
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                />
                <textarea
                  rows={5}
                  value={customContent}
                  onChange={(e) => setCustomContent(e.target.value)}
                  placeholder="Write or paste your story..."
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-xs text-ink focus:border-accent focus:outline-none resize-y"
                />
              </div>
            )}
          </div>

          {/* Studio Customizer Tabs */}
          <div className="rounded-3xl border border-line bg-surface p-5 shadow-card space-y-5">
            <div className="grid grid-cols-3 gap-1 rounded-2xl bg-elevated p-1">
              {[
                { id: 'templates', label: 'Pages (8)', icon: Palette },
                { id: 'fonts', label: 'Fonts (13)', icon: Type },
                { id: 'style', label: 'Layout', icon: AlignLeft },
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition-all ${
                      activeTab === tab.id
                        ? 'bg-surface text-accent shadow-sm'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* TAB 1: 8 Templates */}
            {activeTab === 'templates' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  {STORY_TEMPLATES.map((tpl) => {
                    const selected = tpl.id === templateId;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleSelectTemplate(tpl)}
                        className={`group rounded-2xl border p-2.5 text-left transition-all ${
                          selected
                            ? 'border-accent ring-2 ring-accent/25 bg-accent-soft/30'
                            : 'border-line bg-paper hover:border-accent/50'
                        }`}
                      >
                        <div
                          className={`h-14 w-full border mb-2 flex items-center justify-center text-[10px] font-semibold tracking-wider uppercase ${
                            tpl.id === 'leaf' ? 'rounded-tl-2xl rounded-br-2xl rounded-tr-sm rounded-bl-sm' : 'rounded-xl'
                          } ${tpl.isDark ? 'text-white/85' : 'text-black/65'}`}
                          style={tpl.swatchStyle}
                        >
                          {tpl.id === 'starlit' && '✦ ☾ ✦'}
                          {tpl.id === 'ancient-page' && '§ Scroll'}
                          {tpl.id === 'leaf' && '❧ Leaf'}
                          {tpl.id === 'page' && 'Folio'}
                          {tpl.id === 'sakura' && '✿ Washi'}
                          {tpl.id === 'typewriter' && '№ 042'}
                          {tpl.id === 'royal' && '◆ Royal'}
                          {tpl.id === 'raindrop' && '⋮ Rain'}
                        </div>
                        <p className="text-xs font-semibold text-ink leading-tight truncate">
                          {tpl.name}
                        </p>
                        <p className="text-[10px] text-muted truncate mt-0.5">{tpl.mood}</p>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={handleMatchFont}
                  className="w-full rounded-xl border border-line bg-paper py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent transition-colors"
                >
                  Apply recommended font ({getFontById(template.recommendedFont).name})
                </button>
              </div>
            )}

            {/* TAB 2: 13 Fonts */}
            {activeTab === 'fonts' && (
              <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                {STORY_FONTS.map((f) => {
                  const selected = f.id === fontId;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFontId(f.id)}
                      className={`w-full rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                        selected
                          ? 'border-accent bg-accent-soft/50 ring-1 ring-accent/25'
                          : 'border-line bg-paper hover:border-accent/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink">{f.name}</span>
                        <span className="text-[10px] font-medium uppercase tracking-wider text-muted">
                          {f.category}
                        </span>
                      </div>
                      <p
                        className="mt-1 text-base text-ink/90 truncate"
                        style={{ fontFamily: f.family }}
                      >
                        {f.sample}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {/* TAB 3: Layout & Typography Controls */}
            {activeTab === 'style' && (
              <div className="space-y-5">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted mb-2">
                    Page Shape ({getShapeById(shapeId).name})
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {PAGE_SHAPES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setShapeId(s.id)}
                        className={`rounded-xl border p-2 flex flex-col items-center gap-1.5 transition-all ${
                          shapeId === s.id
                            ? 'border-accent bg-accent-soft/40 ring-1 ring-accent/25'
                            : 'border-line bg-paper hover:border-accent/50'
                        }`}
                      >
                        <div
                          className="h-7 w-10 border border-ink/35 bg-surface"
                          style={s.previewStyle}
                        />
                        <span className="text-[10px] font-semibold text-ink text-center leading-tight">
                          {s.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted mb-2">
                    Font Size
                  </label>
                  <select
                    value={fontSizePx}
                    onChange={(e) => setFontSizeId(Number(e.target.value))}
                    className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm font-medium text-ink focus:border-accent focus:outline-none"
                    aria-label="Font size"
                  >
                    {FONT_SIZE_OPTIONS.map((px) => (
                      <option key={px} value={px}>
                        {px}px
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted mb-2">
                    Text Alignment
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'left', label: 'Left', icon: AlignLeft },
                      { id: 'center', label: 'Center', icon: AlignCenter },
                      { id: 'justify', label: 'Justify', icon: AlignJustify },
                    ].map((opt) => {
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setTextAlign(opt.id)}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition-all ${
                            textAlign === opt.id
                              ? 'border-accent bg-accent text-white'
                              : 'border-line bg-paper text-ink hover:border-accent'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                      Line Spacing
                    </label>
                    <span className="text-xs font-semibold text-ink">{lineHeight.toFixed(2)}×</span>
                  </div>
                  <input
                    type="range"
                    min="1.5"
                    max="2.3"
                    step="0.05"
                    value={lineHeight}
                    onChange={(e) => setLineHeight(parseFloat(e.target.value))}
                    className="w-full accent-accent"
                  />
                </div>

                <label className="flex items-center justify-between rounded-2xl border border-line bg-paper px-4 py-3 cursor-pointer">
                  <div>
                    <p className="text-xs font-semibold text-ink">Classic Drop Cap</p>
                    <p className="text-[11px] text-muted">Large ornate opening letter</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={dropCap}
                    onChange={(e) => setDropCap(e.target.checked)}
                    className="h-4 w-4 rounded accent-accent"
                  />
                </label>
              </div>
            )}

            {/* Quick Actions */}
            <div className="pt-4 border-t border-line grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyText}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-line bg-paper py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent transition-colors"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy Text'}
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-line bg-paper py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent transition-colors"
              >
                <Printer className="h-3.5 w-3.5" />
                Print / PDF
              </button>
            </div>
          </div>
        </aside>

        {/* Right Live Template Canvas */}
        <div className="lg:col-span-8 space-y-4">
          <div className="no-print flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="text-xs text-muted">
              <span className="font-semibold text-ink">{template.name}</span> ·{' '}
              <span className="font-medium text-accent">{font.name}</span> ({font.category})
            </div>
            {activeStory.slug && (
              <Link
                to={`/story/${activeStory.slug}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
              >
                Open full story page
                <ExternalLink className="h-3 w-3" />
              </Link>
            )}
          </div>

          <StoryTemplateCanvas
            story={activeStory}
            template={template}
            font={font}
            fontSizePx={fontSizePx}
            lineHeight={lineHeight}
            textAlign={textAlign}
            dropCap={dropCap}
            shapeId={shapeId}
            isGuestLocked={!isAuthenticated && sourceMode === 'story' && activeStory.id !== DEFAULT_SAMPLE_STORY.id}
          />
        </div>
      </section>

      {/* Gallery: Explore All 8 Templates with Live Stories */}
      <section className="no-print space-y-6 pt-6 border-t border-line">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl font-semibold text-ink">
              Stories Across Every Page Style
            </h2>
            <p className="text-sm text-muted mt-1">
              Click any card below to load that story and template into the studio above.
            </p>
          </div>
          <Link to="/explore" className="text-xs font-semibold text-accent hover:underline">
            Browse all stories →
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {(showcaseStories.length > 0 ? showcaseStories : STORY_TEMPLATES.slice(0, 6).map(() => DEFAULT_SAMPLE_STORY)).map(
            (story, idx) => {
              const cardTpl = STORY_TEMPLATES[idx % STORY_TEMPLATES.length];
              const cardFont = getFontById(cardTpl.recommendedFont);
              return (
                <button
                  key={`${story.id}-${cardTpl.id}-${idx}`}
                  type="button"
                  onClick={() => {
                    setSourceMode('story');
                    setSelectedStoryId(story.id);
                    setTemplateId(cardTpl.id);
                    setFontId(cardFont.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`group relative overflow-hidden p-6 text-left transition-transform duration-300 hover:-translate-y-1 ${cardTpl.className} ${
                    cardTpl.id === 'leaf' ? '' : 'rounded-2xl'
                  }`}
                  style={{ fontFamily: cardFont.family }}
                >
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-sans font-semibold uppercase tracking-wider ${cardTpl.badgeClass}`}
                    >
                      {cardTpl.name}
                    </span>
                    <span className={`text-[10px] font-sans ${cardTpl.mutedTextClass}`}>
                      {cardFont.name}
                    </span>
                  </div>
                  <h3 className="text-xl font-semibold leading-snug line-clamp-2">
                    {story.title}
                  </h3>
                  <p className={`mt-2.5 text-sm leading-relaxed line-clamp-3 opacity-80`}>
                    {story.description || story.content?.slice(0, 140)}
                  </p>
                  <div className={`mt-5 pt-3 border-t ${cardTpl.dividerClass} flex items-center justify-between text-[11px] font-sans ${cardTpl.mutedTextClass}`}>
                    <span>{story.author?.displayName || 'Writer'}</span>
                    <span className="font-semibold group-hover:underline">Try style →</span>
                  </div>
                </button>
              );
            }
          )}
        </div>
      </section>

      {/* Fullscreen Focus Reading Modal */}
      {fullscreen && (
        <div
          className="fixed inset-0 z-[140] overflow-y-auto bg-black/85 backdrop-blur-md p-4 sm:p-10"
          onClick={() => setFullscreen(false)}
        >
          <button
            type="button"
            onClick={() => setFullscreen(false)}
            className="fixed top-5 right-5 z-[150] flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 backdrop-blur-md transition-colors"
            aria-label="Close focus reader"
          >
            <X className="h-5 w-5" />
          </button>
          <div
            className="mx-auto max-w-4xl py-8"
            onClick={(e) => e.stopPropagation()}
          >
            <StoryTemplateCanvas
              story={activeStory}
              template={template}
              font={font}
              fontSizePx={Math.min(52, fontSizePx + 2)}
              lineHeight={lineHeight}
              textAlign={textAlign}
              dropCap={dropCap}
              shapeId={shapeId}
              isGuestLocked={!isAuthenticated && sourceMode === 'story' && activeStory.id !== DEFAULT_SAMPLE_STORY.id}
            />
          </div>
        </div>
      )}
    </div>
  );
}
