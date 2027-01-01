import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Eye,
  PenLine,
  Save,
  Send,
  Trash2,
  X,
  Plus,
  Clock,
  FileText,
  Sparkles,
  LoaderCircle,
  CheckCheck,
  Loader2,
  Check,
  Undo2,
  Users,
  Palette,
  Type,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { estimateReadingTime, renderStoryParagraphs } from '../lib/utils';
import { runOfflineGrammarCheck } from '../lib/grammarRules';
import { PageLoader } from '../components/LoadingSkeleton';
import VoiceNoteRecorder from '../components/VoiceNoteRecorder';
import VoiceNotePlayer from '../components/VoiceNotePlayer';
import StoryTemplateCanvas from '../components/StoryTemplateCanvas';
import {
  STORY_TEMPLATES,
  STORY_FONTS,
  FONT_SIZE_PRESETS,
  PAGE_SHAPES,
  getTemplateById,
  getFontById,
  getShapeById,
  saveStoryStyle,
  getStoryStyle,
} from '../lib/storyTemplates';

export default function StoryEditorPage() {
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const initialVisibility = searchParams.get('visibility') === 'community' ? 'community' : 'public';
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [content, setContent] = useState('');
  const [categorySlug, setCategorySlug] = useState('personal-experiences');
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [preview, setPreview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [correctingGrammar, setCorrectingGrammar] = useState(false);
  const [grammarSuggestion, setGrammarSuggestion] = useState('');
  const [currentStatus, setCurrentStatus] = useState('draft');
  const [visibility, setVisibility] = useState(initialVisibility); // public | community
  const [myCommunity, setMyCommunity] = useState(null);
  const [communityChecked, setCommunityChecked] = useState(false);
  const [voiceNoteUrl, setVoiceNoteUrl] = useState('');
  const [voiceNoteDuration, setVoiceNoteDuration] = useState(0);
  const [voiceBusy, setVoiceBusy] = useState(false);

  // Page Template & Font state
  const [selectedTemplateId, setSelectedTemplateId] = useState('default');
  const [selectedFontId, setSelectedFontId] = useState('source-serif');
  const [selectedFontSizeId, setSelectedFontSizeId] = useState('md');
  const [selectedShapeId, setSelectedShapeId] = useState('rect');
  const [showStylePicker, setShowStylePicker] = useState(true);

  // AI Grammar & Enhance state
  const textareaRef = useRef(null);
  const [selection, setSelection] = useState({ start: 0, end: 0, text: '' });
  const [aiLoading, setAiLoading] = useState(''); // '' | 'grammar' | 'enhance'
  const [aiModal, setAiModal] = useState(null); // { mode, original, suggestion, start, end, isSelection }

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [catData, commData] = await Promise.all([
          api.categories(),
          api.myCommunityData().catch(() => null),
        ]);
        if (active) {
          setCategories(catData.categories || []);
          setMyCommunity(commData?.myCommunity || null);
          setCommunityChecked(true);
        }

        if (editId) {
          const data = await api.story(editId);
          if (!active) return;
          if (data.story.author?.id !== user?.id) {
            showToast('You can only edit your own stories.', 'error');
            navigate('/');
            return;
          }
          setTitle(data.story.title);
          setDescription(data.story.description || '');
          setContent(data.story.content);
          setCategorySlug(data.story.category?.slug || 'personal-experiences');
          setTags(data.story.tags || []);
          setCurrentStatus(data.story.status);
          setVisibility(data.story.visibility || 'public');
          setVoiceNoteUrl(data.story.voiceNoteUrl || '');
          setVoiceNoteDuration(data.story.voiceNoteDuration || 0);
          const savedStyle = getStoryStyle(data.story);
          if (savedStyle) {
            setSelectedTemplateId(savedStyle.templateId || 'default');
            setSelectedFontId(savedStyle.fontId || 'source-serif');
            setSelectedFontSizeId(savedStyle.fontSizeId || 'md');
            setSelectedShapeId(savedStyle.shapeId || 'rect');
          }
        }
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [editId, navigate, showToast, user?.id]);

  const wordCount = content.trim() ? content.trim().split(/\s+/).filter(Boolean).length : 0;
  const readingTime = estimateReadingTime(content);

  const addTag = () => {
    const clean = tagInput
      .toLowerCase()
      .trim()
      .replace(/^#/, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .slice(0, 32);
    if (!clean) return;
    if (tags.length >= 8) {
      showToast('You can add up to 8 tags.', 'info');
      return;
    }
    if (!tags.includes(clean)) {
      setTags((prev) => [...prev, clean]);
    }
    setTagInput('');
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag();
    }
  };

  const removeTag = (tag) => {
    setTags((prev) => prev.filter((t) => t !== tag));
  };

  const handleCorrectGrammar = async () => {
    if (!content.trim()) {
      showToast('Write something before checking grammar.', 'error');
      return;
    }

    setCorrectingGrammar(true);
    setGrammarSuggestion('');
    try {
      const data = await api.correctGrammar(content);
      if (data.correctedText === content) {
        showToast('Your story looks grammatically clear.', 'success');
      } else {
        setGrammarSuggestion(data.correctedText);
        showToast('Gemini found changes you can review.', 'info');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCorrectingGrammar(false);
    }
  };

  const applyGrammarSuggestion = () => {
    setContent(grammarSuggestion);
    setGrammarSuggestion('');
    showToast('Grammar corrections applied.', 'success');
  };

  const handleSave = async (status) => {
    if (title.trim().length < 3) {
      showToast('Please give your story a title (at least 3 characters).', 'error');
      return;
    }
    if (content.trim().length < 10) {
      showToast('Write at least a short paragraph before saving.', 'error');
      return;
    }

    if (voiceBusy) {
      showToast('Finish or cancel your voice note recording before saving.', 'info');
      return;
    }
    if (visibility === 'community' && !myCommunity) {
      showToast('Please create your community first to share community-only stories.', 'info');
      navigate('/community?tab=mine');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        content: content.trim(),
        categorySlug,
        tags,
        status,
        visibility,
        voiceNoteUrl,
        voiceNoteDuration,
      };
      const res = editId
        ? await api.updateStory(editId, payload)
        : await api.createStory(payload);

      setCurrentStatus(res.story.status);
      saveStoryStyle([res.story.id, res.story.slug], {
        templateId: selectedTemplateId,
        fontId: selectedFontId,
        fontSizeId: selectedFontSizeId,
        shapeId: selectedShapeId,
      });
      showToast(
        status === 'published'
          ? visibility === 'community'
            ? 'Shared privately with your community!'
            : 'Your story is now live on SoulScript!'
          : 'Draft saved safely.',
        'success'
      );
      if (status === 'published') {
        navigate(visibility === 'community' ? '/community?tab=feed' : `/story/${res.story.slug}`);
      } else if (!editId) {
        navigate(`/write?edit=${res.story.id}`, { replace: true });
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editId) return;
    if (!window.confirm('Delete this story permanently? This cannot be undone.')) return;
    try {
      await api.deleteStory(editId);
      showToast('Story deleted.', 'info');
      navigate(`/profile/${user.username}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const syncSelection = () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart || 0;
    const end = el.selectionEnd || 0;
    const selectedText = end > start ? el.value.slice(start, end) : '';
    setSelection({ start, end, text: selectedText });
  };

  const runAiAssist = async (mode) => {
    const hasSelection = selection.text.trim().length > 0;
    const targetText = hasSelection ? selection.text : content;
    if (targetText.trim().length < 3) {
      showToast(
        mode === 'enhance'
          ? 'Select a sentence or write a few words first.'
          : 'Write a few words before checking grammar.',
        'info'
      );
      return;
    }

    if (mode === 'enhance' && !hasSelection) {
      showToast('Highlight / select a sentence or text first to enhance it.', 'info');
      return;
    }

    setAiLoading(mode);
    try {
      const res = await api.aiAssist({ text: targetText, mode });
      if (mode === 'grammar' && (!res.result || res.result.trim() === targetText.trim())) {
        showToast('Your text looks grammatically clear!', 'success');
        return;
      }
      setAiModal({
        mode,
        original: targetText,
        suggestion: res.result,
        start: hasSelection ? selection.start : 0,
        end: hasSelection ? selection.end : content.length,
        isSelection: hasSelection,
      });
    } catch (err) {
      showToast(err.message || 'AI request failed. Please try again.', 'error');
    } finally {
      setAiLoading('');
    }
  };

  const applyAiSuggestion = () => {
    if (!aiModal) return;
    if (aiModal.isSelection) {
      const next =
        content.slice(0, aiModal.start) + aiModal.suggestion + content.slice(aiModal.end);
      setContent(next);
    } else {
      setContent(aiModal.suggestion);
    }
    setSelection({ start: 0, end: 0, text: '' });
    setAiModal(null);
    showToast(
      aiModal.mode === 'enhance' ? 'Selection enhanced!' : 'Grammar corrections applied!',
      'success'
    );
  };

  if (loading) return <PageLoader />;

  const selectedCategoryName = categories.find((c) => c.slug === categorySlug)?.name || categorySlug;
  const activeTemplate = selectedTemplateId !== 'default' ? getTemplateById(selectedTemplateId) : null;
  const activeFont = getFontById(selectedFontId);
  const activeFontSize =
    FONT_SIZE_PRESETS.find((p) => p.id === selectedFontSizeId) || FONT_SIZE_PRESETS[1];
  const activeShape = getShapeById(selectedShapeId);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      {/* Top Distraction-Free Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-6 mb-8 border-b border-line">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm font-medium text-muted">
            <FileText className="h-4 w-4 text-accent" />
            <span>{editId ? (currentStatus === 'published' ? 'Editing published story' : 'Editing draft') : 'New story'}</span>
          </div>
          <span className="hidden sm:inline text-xs text-muted">·</span>
          <span className="hidden sm:inline-flex items-center gap-1 text-xs text-muted">
            <Clock className="h-3.5 w-3.5" />
            {wordCount} words · {readingTime} min read
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreview((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
              preview
                ? 'border-accent bg-accent-soft text-accent'
                : 'border-line bg-surface text-ink hover:border-accent'
            }`}
          >
            {preview ? <PenLine className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {preview ? 'Back to Editor' : 'Preview'}
          </button>

          <button
            type="button"
            disabled={saving || voiceBusy}
            onClick={() => handleSave('draft')}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-elevated disabled:opacity-50 transition-colors"
          >
            <Save className="h-3.5 w-3.5" />
            Save Draft
          </button>

          <button
            type="button"
            disabled={saving || voiceBusy}
            onClick={() => handleSave('published')}
            className="inline-flex items-center gap-1.5 rounded-full bg-accent px-5 py-2 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-50 transition-colors shadow-sm"
          >
            <Send className="h-3.5 w-3.5" />
            {saving ? 'Saving…' : currentStatus === 'published' && editId ? 'Update' : 'Publish'}
          </button>

          {editId && (
            <button
              type="button"
              onClick={handleDelete}
              className="rounded-full p-2 text-muted hover:text-rose-600 hover:bg-elevated transition-colors"
              title="Delete story"
              aria-label="Delete story"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {preview ? (
        activeTemplate ? (
          <div className="animate-fade-up space-y-6">
            {voiceNoteUrl && (
              <VoiceNotePlayer
                src={voiceNoteUrl}
                durationHint={voiceNoteDuration}
                label="Author’s voice note"
              />
            )}
            <StoryTemplateCanvas
              story={{
                title: title || 'Untitled Story',
                description,
                content,
                category: { name: selectedCategoryName, slug: categorySlug },
                readingTime,
                publishedAt: new Date().toISOString(),
                author: user,
              }}
              template={activeTemplate}
              font={activeFont}
              fontSizePx={activeFontSize.px}
              shapeId={selectedShapeId}
              dropCap
            />
          </div>
        ) : (
          <div className="animate-fade-up rounded-3xl border border-line bg-surface p-8 sm:p-12 shadow-card">
            <div className="flex items-center gap-2 text-xs text-muted mb-5">
              <span className="rounded-full bg-accent-soft px-3 py-1 font-semibold text-accent">
                {selectedCategoryName}
              </span>
              <span>{readingTime} min read</span>
              <span>·</span>
              <span>Preview mode</span>
            </div>
            <h1
              className="text-3xl sm:text-5xl font-semibold text-ink leading-tight"
              style={{ fontFamily: activeFont.family }}
            >
              {title || 'Untitled Story'}
            </h1>
            {description && (
              <p
                className="mt-4 text-lg italic text-muted leading-relaxed"
                style={{ fontFamily: activeFont.family }}
              >
                {description}
              </p>
            )}
            <div className="my-8 border-t border-line" />
            {voiceNoteUrl && (
              <VoiceNotePlayer
                src={voiceNoteUrl}
                durationHint={voiceNoteDuration}
                label="Author’s voice note"
                className="mb-8"
              />
            )}
            <div
              className="story-prose text-ink/95"
              style={{ fontFamily: activeFont.family, fontSize: `${activeFontSize.px}px` }}
            >
              {renderStoryParagraphs(content).length > 0 ? (
                renderStoryParagraphs(content).map((p, idx) => (
                  <p key={idx} className="whitespace-pre-line">
                    {p}
                  </p>
                ))
              ) : (
                <p className="text-muted italic">Your story preview will appear here as you write.</p>
              )}
            </div>
            {tags.length > 0 && (
              <div className="mt-10 flex flex-wrap gap-2">
                {tags.map((t) => (
                  <span key={t} className="rounded-full border border-line bg-paper px-3 py-1 text-xs text-muted">
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </div>
        )
      ) : (
        <div className="space-y-6 animate-fade-up">
          {/* Title */}
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={140}
            placeholder="Title of your story…"
            className="w-full bg-transparent font-display text-3xl sm:text-5xl font-semibold text-ink placeholder:text-muted/50 focus:outline-none leading-tight"
          />

          {/* Short Description */}
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={320}
            rows={2}
            placeholder="Add a short description or hook that invites readers in (optional)…"
            className="w-full bg-transparent font-reading text-lg text-muted placeholder:text-muted/50 focus:outline-none resize-none border-b border-line pb-4"
          />

          {/* Metadata Row: Category, Visibility & Tags */}
          <div className="grid gap-4 sm:grid-cols-3 rounded-2xl border border-line bg-surface p-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                Category / Genre
              </label>
              <select
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                Who can read?
              </label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value)}
                className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="public">Everyone (Public)</option>
                <option value="community">My Community Only</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                Tags ({tags.length}/8)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                  placeholder="Add a tag & press Enter"
                  className="flex-1 rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addTag}
                  className="rounded-xl border border-line bg-elevated px-3 text-ink hover:border-accent hover:text-accent transition-colors"
                  aria-label="Add tag"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              {tags.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        aria-label={`Remove ${tag}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Prompt user to create a community first if they chose Community Only */}
          {visibility === 'community' && communityChecked && !myCommunity && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/40 bg-accent-soft/50 px-5 py-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-white">
                  <Users className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">
                    Create your community first
                  </p>
                  <p className="text-xs text-muted mt-0.5">
                    You don’t have a community yet. Start one so approved members can read this story.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/community?tab=mine')}
                className="rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover transition-colors shadow-sm shrink-0"
              >
                Create Community
              </button>
            </div>
          )}

          {/* Voice Note Recorder */}
          <VoiceNoteRecorder
            voiceNoteUrl={voiceNoteUrl}
            voiceNoteDuration={voiceNoteDuration}
            onChange={({ voiceNoteUrl: url, voiceNoteDuration: dur }) => {
              setVoiceNoteUrl(url);
              setVoiceNoteDuration(dur);
            }}
            onBusyChange={setVoiceBusy}
          />

          {/* AI Writing Assistant Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 shadow-sm">
            <div className="flex items-center gap-2 text-xs text-muted">
              <Sparkles className="h-4 w-4 text-accent shrink-0" />
              {selection.text.trim() ? (
                <span className="font-medium text-ink">
                  {selection.text.trim().split(/\s+/).length} words selected — ready for AI
                </span>
              ) : (
                <span>Select any sentence to enhance it, or check your full story grammar.</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={Boolean(aiLoading) || !content.trim()}
                onClick={() => runAiAssist('grammar')}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-accent hover:text-accent disabled:opacity-45 transition-colors"
              >
                {aiLoading === 'grammar' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCheck className="h-3.5 w-3.5 text-accent" />
                )}
                <span>{selection.text.trim() ? 'Fix Selected Grammar' : 'Fix Grammar'}</span>
              </button>

              <button
                type="button"
                disabled={Boolean(aiLoading) || !selection.text.trim()}
                onClick={() => runAiAssist('enhance')}
                title={selection.text.trim() ? 'Enhance selected text with Groq AI' : 'Select text in your story first'}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all disabled:opacity-45 ${
                  selection.text.trim()
                    ? 'bg-accent text-white hover:bg-accent-hover shadow-sm'
                    : 'border border-accent/40 bg-accent-soft text-accent'
                }`}
              >
                {aiLoading === 'enhance' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                <span>Enhance Selection</span>
              </button>
            </div>
          </div>

          {/* Page Template & Font Picker */}
          <div className="rounded-2xl border border-line bg-surface p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowStylePicker((prev) => !prev)}
                className="inline-flex items-center gap-2 text-sm font-semibold text-ink hover:text-accent transition-colors"
              >
                <Palette className="h-4 w-4 text-accent" />
                <span>Page Template &amp; Font</span>
                <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-medium text-accent">
                  {activeTemplate ? activeTemplate.name : 'Default'} · {activeFont.name}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShowStylePicker((prev) => !prev)}
                className="text-xs font-medium text-muted hover:text-ink"
              >
                {showStylePicker ? 'Hide options' : 'Customize'}
              </button>
            </div>

            {showStylePicker && (
              <div className="space-y-4 pt-1 border-t border-line/70">
                {/* 8 Templates + Default */}
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-2.5">
                    Choose a Page Template (8 artistic pages)
                  </p>
                  <div className="flex gap-2.5 overflow-x-auto pb-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedTemplateId('default')}
                      className={`shrink-0 w-24 rounded-xl border p-2 text-left transition-all ${
                        selectedTemplateId === 'default'
                          ? 'border-accent ring-2 ring-accent/25 bg-accent-soft/30'
                          : 'border-line bg-paper hover:border-accent/50'
                      }`}
                    >
                      <div className="h-10 w-full rounded-lg border border-dashed border-line bg-surface flex items-center justify-center text-[10px] font-semibold text-muted mb-1.5">
                        Plain
                      </div>
                      <p className="text-[11px] font-semibold text-ink truncate">Default</p>
                    </button>

                    {STORY_TEMPLATES.map((tpl) => {
                      const isSelected = selectedTemplateId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => setSelectedTemplateId(tpl.id)}
                          className={`shrink-0 w-28 rounded-xl border p-2 text-left transition-all ${
                            isSelected
                              ? 'border-accent ring-2 ring-accent/25 bg-accent-soft/30'
                              : 'border-line bg-paper hover:border-accent/50'
                          }`}
                        >
                          <div
                            className={`h-10 w-full border mb-1.5 flex items-center justify-center text-[9px] font-semibold tracking-wider uppercase ${
                              tpl.id === 'leaf'
                                ? 'rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm'
                                : 'rounded-lg'
                            } ${tpl.isDark ? 'text-white/90' : 'text-black/70'}`}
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
                          <p className="text-[11px] font-semibold text-ink truncate">{tpl.name}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Page Shape Selector */}
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-2">
                    Choose a Page Shape ({activeShape.name})
                  </p>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {PAGE_SHAPES.map((s) => {
                      const active = selectedShapeId === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSelectedShapeId(s.id)}
                          className={`shrink-0 rounded-xl border px-3 py-2 flex items-center gap-2 transition-all ${
                            active
                              ? 'border-accent bg-accent-soft/40 ring-1 ring-accent/25 text-ink'
                              : 'border-line bg-paper text-muted hover:border-accent/50 hover:text-ink'
                          }`}
                        >
                          <span
                            className="inline-block h-5 w-7 border border-current bg-surface/80"
                            style={s.previewStyle}
                          />
                          <span className="text-xs font-semibold whitespace-nowrap">{s.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 13 Fonts & Size */}
                <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                  <div className="flex-1">
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted mb-1.5">
                      <Type className="h-3.5 w-3.5 text-accent" />
                      Choose a Font (13 styles)
                    </label>
                    <select
                      value={selectedFontId}
                      onChange={(e) => setSelectedFontId(e.target.value)}
                      style={{ fontFamily: activeFont.family }}
                      className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                    >
                      {STORY_FONTS.map((f) => (
                        <option
                          key={f.id}
                          value={f.id}
                          style={{ fontFamily: f.family }}
                        >
                          {f.name} — {f.category}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted mb-1.5">
                      Font Size ({activeFontSize.px}px)
                    </label>
                    <div className="inline-flex items-center gap-1 rounded-xl border border-line bg-paper p-1">
                      {FONT_SIZE_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setSelectedFontSizeId(preset.id)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                            selectedFontSizeId === preset.id
                              ? 'bg-accent text-white shadow-sm'
                              : 'text-ink hover:bg-elevated'
                          }`}
                          title={`${preset.px}px`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {activeTemplate && (
                    <button
                      type="button"
                      onClick={() => setSelectedFontId(activeTemplate.recommendedFont)}
                      className="shrink-0 rounded-xl border border-line bg-paper px-3.5 py-2.5 text-xs font-semibold text-ink hover:border-accent hover:text-accent transition-colors"
                    >
                      Match {activeTemplate.name} font
                    </button>
                  )}
                </div>

                {/* Quick Font Preview Pills */}
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {STORY_FONTS.map((f) => {
                    const active = selectedFontId === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSelectedFontId(f.id)}
                        style={{ fontFamily: f.family }}
                        className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-all ${
                          active
                            ? 'border-accent bg-accent text-white shadow-sm'
                            : 'border-line bg-paper text-ink hover:border-accent/60'
                        }`}
                        title={f.category}
                      >
                        {f.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Plain Text Writing Canvas (Live-styled with chosen template, shape & font) */}
          <div
            className={`transition-all duration-500 p-6 sm:p-10 ${
              activeTemplate
                ? `${activeTemplate.className} ${activeShape.className}`
                : `border border-line bg-surface shadow-card ${activeShape.className}`
            }`}
          >
            {activeTemplate && (
              <div
                className={`mb-4 pb-3 border-b ${activeTemplate.dividerClass} flex items-center justify-between text-[11px] font-sans uppercase tracking-widest ${activeTemplate.mutedTextClass}`}
              >
                <span>{activeTemplate.name}</span>
                <span>{activeFont.name}</span>
              </div>
            )}
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onSelect={syncSelection}
              onKeyUp={syncSelection}
              onMouseUp={syncSelection}
              onTouchEnd={syncSelection}
              rows={18}
              placeholder="Once upon a quiet evening…&#10;&#10;Press Enter twice to start a new paragraph."
              style={{ fontFamily: activeFont.family, fontSize: `${activeFontSize.px}px` }}
              className={`w-full bg-transparent leading-[1.88] focus:outline-none resize-y min-h-[380px] ${
                activeTemplate
                  ? activeTemplate.isDark
                    ? 'text-[#f4efe3] placeholder:text-white/40'
                    : 'text-inherit placeholder:text-black/35'
                  : 'text-ink placeholder:text-muted/45'
              }`}
            />
          </div>
        </div>
      )}

      {/* Original vs AI Suggestion Review Modal */}
      {aiModal && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          onClick={() => setAiModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-up w-full max-w-3xl rounded-3xl border border-line bg-surface p-6 sm:p-7 shadow-lift space-y-5 max-h-[88vh] flex flex-col"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  {aiModal.mode === 'enhance' ? (
                    <Sparkles className="h-4 w-4" />
                  ) : (
                    <CheckCheck className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <h3 className="font-display text-2xl font-semibold text-ink">
                    {aiModal.mode === 'enhance' ? 'Enhanced with AI' : 'Grammar Check'}
                  </h3>
                  <p className="text-xs text-muted">
                    {aiModal.isSelection ? 'Review changes for your selected text' : 'Review changes for your story'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAiModal(null)}
                className="rounded-full p-2 text-muted hover:bg-elevated hover:text-ink"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 overflow-y-auto flex-1 pr-1">
              <div className="rounded-2xl border border-line bg-paper p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-2">
                  Original
                </p>
                <p className="font-reading text-sm leading-relaxed text-muted whitespace-pre-wrap">
                  {aiModal.original}
                </p>
              </div>
              <div className="rounded-2xl border border-accent/40 bg-accent-soft/40 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-accent mb-2">
                  AI Suggestion
                </p>
                <p className="font-reading text-sm leading-relaxed text-ink whitespace-pre-wrap">
                  {aiModal.suggestion}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-line">
              <button
                type="button"
                onClick={() => setAiModal(null)}
                className="rounded-full px-4 py-2 text-sm font-medium text-muted hover:text-ink"
              >
                Keep Original
              </button>
              <button
                type="button"
                onClick={applyAiSuggestion}
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white hover:bg-accent-hover transition-colors"
              >
                <Check className="h-4 w-4" />
                Apply Change
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
