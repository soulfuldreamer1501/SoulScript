import React, { useEffect, useState } from 'react';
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
  Check,
  Undo2,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { estimateReadingTime, renderStoryParagraphs } from '../lib/utils';
import { PageLoader } from '../components/LoadingSkeleton';

export default function StoryEditorPage() {
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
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

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const catData = await api.categories();
        if (active) setCategories(catData.categories || []);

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

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        content: content.trim(),
        categorySlug,
        tags,
        status,
      };
      const res = editId
        ? await api.updateStory(editId, payload)
        : await api.createStory(payload);

      setCurrentStatus(res.story.status);
      showToast(
        status === 'published'
          ? 'Your story is now live on SoulScript!'
          : 'Draft saved safely.',
        'success'
      );
      if (status === 'published') {
        navigate(`/story/${res.story.slug}`);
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

  if (loading) return <PageLoader />;

  const selectedCategoryName = categories.find((c) => c.slug === categorySlug)?.name || categorySlug;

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
            disabled={saving}
            onClick={() => handleSave('draft')}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-elevated disabled:opacity-50 transition-colors"
          >
            <Save className="h-3.5 w-3.5" />
            Save Draft
          </button>

          <button
            type="button"
            disabled={saving}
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
        <div className="animate-fade-up rounded-3xl border border-line bg-surface p-8 sm:p-12 shadow-card">
          <div className="flex items-center gap-2 text-xs text-muted mb-5">
            <span className="rounded-full bg-accent-soft px-3 py-1 font-semibold text-accent">
              {selectedCategoryName}
            </span>
            <span>{readingTime} min read</span>
            <span>·</span>
            <span>Preview mode</span>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-ink leading-tight">
            {title || 'Untitled Story'}
          </h1>
          {description && (
            <p className="mt-4 font-reading text-lg italic text-muted leading-relaxed">
              {description}
            </p>
          )}
          <div className="my-8 border-t border-line" />
          <div className="font-reading story-prose text-ink/95">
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

          {/* Metadata Row: Category & Tags */}
          <div className="grid gap-4 sm:grid-cols-2 rounded-2xl border border-line bg-surface p-4">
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

          {/* Plain Text Writing Canvas */}
          <div className="rounded-3xl border border-line bg-surface p-6 sm:p-8 shadow-card">
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-line pb-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">Story text</span>
              <button
                type="button"
                onClick={handleCorrectGrammar}
                disabled={correctingGrammar || !content.trim()}
                className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent-soft px-3.5 py-2 text-xs font-semibold text-accent transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-50"
              >
                {correctingGrammar ? (
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {correctingGrammar ? 'Checking grammar…' : 'Correct grammar with Gemini'}
              </button>
            </div>

            {grammarSuggestion && (
              <div className="mb-5 rounded-2xl border border-accent/30 bg-accent-soft/40 p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-ink">Gemini suggested corrections</p>
                    <p className="mt-0.5 text-xs text-muted">Review the result before replacing your draft.</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => setGrammarSuggestion('')}
                      className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-muted hover:text-ink"
                    >
                      <Undo2 className="h-3 w-3" />
                      Keep original
                    </button>
                    <button
                      type="button"
                      onClick={applyGrammarSuggestion}
                      className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover"
                    >
                      <Check className="h-3 w-3" />
                      Apply
                    </button>
                  </div>
                </div>
                <div className="max-h-72 overflow-y-auto whitespace-pre-line rounded-xl border border-line bg-paper p-4 font-reading text-sm leading-relaxed text-ink">
                  {grammarSuggestion}
                </div>
              </div>
            )}

            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={18}
              placeholder="Once upon a quiet evening…&#10;&#10;Press Enter twice to start a new paragraph."
              className="w-full bg-transparent font-reading text-lg leading-[1.88] text-ink placeholder:text-muted/45 focus:outline-none resize-y min-h-[380px]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
