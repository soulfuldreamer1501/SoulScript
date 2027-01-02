import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Heart,
  Bookmark,
  Share2,
  Clock,
  Calendar,
  ArrowLeft,
  Pencil,
  Trash2,
  Eye,
  MessageCircle,
  Palette,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/Avatar';
import StoryCard from '../components/StoryCard';
import ShareModal from '../components/ShareModal';
import CommentSection from '../components/CommentSection';
import VoiceNotePlayer from '../components/VoiceNotePlayer';
import StoryTemplateCanvas from '../components/StoryTemplateCanvas';
import StoryReadLock from '../components/StoryReadLock';
import { PageLoader } from '../components/LoadingSkeleton';
import { formatCount, formatDate, getGuestStoryPreview, renderStoryParagraphs } from '../lib/utils';
import { getFontById, getStoryStyle, getTemplateById, resolveFontSizePx } from '../lib/storyTemplates';

export default function StoryReadPage() {
  const { slug } = useParams();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [story, setStory] = useState(null);
  const [moreFromAuthor, setMoreFromAuthor] = useState([]);
  const [comments, setComments] = useState([]);
  const [commentsTotal, setCommentsTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);
  const [showPlainMode, setShowPlainMode] = useState(false);
  const [error, setError] = useState('');

  const loadComments = useCallback(async (storyId) => {
    try {
      const data = await api.comments(storyId);
      setComments(data.comments || []);
      setCommentsTotal(data.total || 0);
    } catch {
      // Ignore comment fetch errors
    }
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    api
      .story(slug)
      .then((data) => {
        if (!active) return;
        setStory(data.story);
        setMoreFromAuthor(data.moreFromAuthor || []);
        loadComments(data.story.id);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Story not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, loadComments]);

  const handleLike = async () => {
    if (!isAuthenticated) {
      showToast('Sign in to like this story.', 'info');
      navigate('/auth');
      return;
    }
    try {
      const res = await api.toggleLike(story.id);
      setStory((prev) => ({ ...prev, isLiked: res.liked, likesCount: res.likesCount }));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleBookmark = async () => {
    if (!isAuthenticated) {
      showToast('Sign in to bookmark stories.', 'info');
      navigate('/auth');
      return;
    }
    try {
      const res = await api.toggleBookmark(story.id);
      setStory((prev) => ({ ...prev, isBookmarked: res.bookmarked }));
      showToast(res.bookmarked ? 'Saved to bookmarks.' : 'Removed from bookmarks.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleFollow = async () => {
    if (!isAuthenticated) {
      showToast('Sign in to follow writers.', 'info');
      navigate('/auth');
      return;
    }
    try {
      const res = await api.toggleFollow(story.author.username);
      setStory((prev) => ({ ...prev, isFollowingAuthor: res.following }));
      showToast(
        res.following
          ? `Now following @${story.author.username}.`
          : `Unfollowed @${story.author.username}.`,
        'info'
      );
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to permanently delete this story?')) return;
    try {
      await api.deleteStory(story.id);
      showToast('Story deleted.', 'info');
      navigate(`/profile/${user.username}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <PageLoader />;

  if (error || !story) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-semibold text-ink">Story unavailable</h1>
        <p className="mt-3 text-muted">{error || 'This story may have been removed or set to draft.'}</p>
        <Link
          to="/explore"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white"
        >
          Explore other stories
        </Link>
      </div>
    );
  }

  const isOwner = user?.id === story.author?.id;
  const paragraphs = renderStoryParagraphs(story.content);
  const isGuestLocked = !isAuthenticated && story.status === 'published';
  const guestPreview = isGuestLocked ? getGuestStoryPreview(story.content) : null;
  const visibleParagraphs = guestPreview ? guestPreview.visibleParagraphs : paragraphs;
  const savedStyle = getStoryStyle(story);
  const storyTemplate =
    savedStyle?.templateId && savedStyle.templateId !== 'default'
      ? getTemplateById(savedStyle.templateId)
      : null;
  const storyFont = getFontById(savedStyle?.fontId || storyTemplate?.recommendedFont || 'source-serif');
  const storyFontSizePx = resolveFontSizePx(savedStyle?.fontSizeId, 19);

  return (
    <article className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Back navigation */}
      <div className="flex items-center justify-between gap-4 mb-8">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to stories
        </Link>
        <div className="flex items-center gap-2">
          {story.status === 'draft' && (
            <span className="rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 px-3 py-1 text-xs font-semibold">
              Draft Preview
            </span>
          )}
          {isOwner && (
            <>
              <Link
                to={`/write?edit=${story.id}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-accent hover:text-accent transition-colors"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Link>
              <button
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </>
          )}
        </div>
      </div>

      {/* Category & Title */}
      <header className="space-y-5 pb-8 border-b border-line">
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
          <Link
            to={`/explore?category=${story.category?.slug}`}
            className="rounded-full bg-accent-soft px-3 py-1 font-semibold text-accent hover:opacity-90"
          >
            {story.category?.name}
          </Link>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {story.readingTime} min read
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {formatDate(story.publishedAt)}
          </span>
          {story.status === 'published' && (
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" />
              {formatCount(story.viewsCount)} reads
            </span>
          )}
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-ink leading-[1.12]">
          {story.title}
        </h1>

        {story.description && (
          <p className="font-reading text-lg sm:text-xl text-muted leading-relaxed italic">
            {story.description}
          </p>
        )}

        {/* Author Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-3">
          <Link
            to={`/profile/${story.author?.username}`}
            className="flex items-center gap-3 group"
          >
            <Avatar user={story.author} size="md" />
            <div>
              <p className="text-sm font-semibold text-ink group-hover:text-accent transition-colors">
                {story.author?.displayName}
              </p>
              <p className="text-xs text-muted">@{story.author?.username}</p>
            </div>
          </Link>

          {!isOwner && story.author && (
            <button
              onClick={handleFollow}
              className={`rounded-full px-5 py-2 text-xs font-semibold transition-colors ${
                story.isFollowingAuthor
                  ? 'border border-line bg-elevated text-ink hover:border-rose-400 hover:text-rose-600'
                  : 'bg-ink text-paper hover:bg-accent hover:text-white'
              }`}
            >
              {story.isFollowingAuthor ? 'Following' : 'Follow writer'}
            </button>
          )}
        </div>
      </header>

      {/* Action Bar */}
      {story.status === 'published' && (
        <div className="flex items-center justify-between py-4 border-b border-line mb-10">
          <div className="flex items-center gap-5">
            <button
              onClick={handleLike}
              className={`inline-flex items-center gap-2 text-sm font-medium transition-colors ${
                story.isLiked ? 'text-accent' : 'text-muted hover:text-accent'
              }`}
            >
              <Heart className={`h-5 w-5 ${story.isLiked ? 'fill-accent' : ''}`} />
              <span>{story.likesCount}</span>
            </button>
            <a
              href="#comments"
              className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink transition-colors"
            >
              <MessageCircle className="h-5 w-5" />
              <span>{commentsTotal}</span>
            </a>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to={`/templates?story=${encodeURIComponent(story.slug)}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-1.5 text-xs font-medium text-ink hover:border-accent hover:text-accent transition-colors"
              title="Read this story on an artistic template"
            >
              <Palette className="h-4 w-4 text-accent" />
              <span className="hidden sm:inline">Templates</span>
            </Link>
            <button
              onClick={handleBookmark}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                story.isBookmarked
                  ? 'bg-accent-soft text-accent'
                  : 'border border-line text-muted hover:text-ink'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${story.isBookmarked ? 'fill-accent' : ''}`} />
              <span>{story.isBookmarked ? 'Saved' : 'Save'}</span>
            </button>
            <button
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-1.5 text-xs font-medium text-ink hover:border-accent hover:text-accent transition-colors"
            >
              <Share2 className="h-4 w-4" />
              <span>Share</span>
            </button>
          </div>
        </div>
      )}

      {/* Attached Voice Note */}
      {story.voiceNoteUrl && (
        <VoiceNotePlayer
          src={story.voiceNoteUrl}
          durationHint={story.voiceNoteDuration}
          label="Listen to author’s voice note"
          authorName={story.author?.displayName}
          className="mb-8 max-w-[68ch] mx-auto"
        />
      )}

      {/* Full Story Reading Body */}
      {storyTemplate && !showPlainMode ? (
        <div className="my-8 space-y-3">
          <div className="flex items-center justify-between text-xs text-muted px-1">
            <span>
              Styled with <strong className="text-ink">{storyTemplate.name}</strong> · {storyFont.name}
            </span>
            <button
              type="button"
              onClick={() => setShowPlainMode(true)}
              className="text-accent hover:underline font-medium"
            >
              Switch to plain reader
            </button>
          </div>
          <StoryTemplateCanvas
            story={story}
            template={storyTemplate}
            font={storyFont}
            fontSizePx={storyFontSizePx}
            shapeId={savedStyle?.shapeId || 'rect'}
            isGuestLocked={isGuestLocked}
            dropCap
          />
        </div>
      ) : (
        <div className="my-8">
          {storyTemplate && (
            <div className="max-w-[68ch] mx-auto mb-4 flex justify-end">
              <button
                type="button"
                onClick={() => setShowPlainMode(false)}
                className="text-xs font-medium text-accent hover:underline"
              >
                Show {storyTemplate.name} template
              </button>
            </div>
          )}
          <div
            className="story-prose text-ink/95 max-w-[68ch] mx-auto"
            style={
              savedStyle
                ? { fontFamily: storyFont.family, fontSize: `${storyFontSizePx}px` }
                : undefined
            }
          >
            {visibleParagraphs.map((para, idx) => (
              <p key={idx} className="whitespace-pre-line">
                {para}
              </p>
            ))}
          </div>

          {guestPreview?.isLocked && (
            <div className="max-w-[68ch] mx-auto">
              <StoryReadLock teaserText={guestPreview.teaserBlurText} />
            </div>
          )}
        </div>
      )}

      {/* Tags */}
      {story.tags?.length > 0 && (
        <div className="mt-10 flex flex-wrap gap-2">
          {story.tags.map((tag) => (
            <Link
              key={tag}
              to={`/explore?tag=${encodeURIComponent(tag)}`}
              className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-muted hover:border-accent hover:text-accent transition-colors"
            >
              #{tag}
            </Link>
          ))}
        </div>
      )}

      {/* Author Bio Card */}
      {story.author && (
        <div className="mt-12 rounded-3xl border border-line bg-surface p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 shadow-card">
          <div className="flex items-start gap-4">
            <Link to={`/profile/${story.author.username}`}>
              <Avatar user={story.author} size="lg" />
            </Link>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Written by
              </p>
              <Link
                to={`/profile/${story.author.username}`}
                className="font-display text-2xl font-semibold text-ink hover:text-accent transition-colors"
              >
                {story.author.displayName}
              </Link>
              <p className="mt-1 text-sm text-muted max-w-md leading-relaxed">
                {story.author.bio || 'A storyteller sharing words on SoulScript.'}
              </p>
            </div>
          </div>
          {!isOwner && (
            <button
              onClick={handleFollow}
              className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${
                story.isFollowingAuthor
                  ? 'border border-line bg-elevated text-ink'
                  : 'bg-accent text-white hover:bg-accent-hover'
              }`}
            >
              {story.isFollowingAuthor ? 'Following' : 'Follow'}
            </button>
          )}
        </div>
      )}

      {/* Comments */}
      {story.status === 'published' && (
        <CommentSection
          storyId={story.id}
          comments={comments}
          total={commentsTotal}
          onRefresh={() => loadComments(story.id)}
        />
      )}

      {/* More from the same author */}
      {moreFromAuthor.length > 0 && (
        <section className="mt-16 pt-10 border-t border-line">
          <h2 className="font-display text-2xl font-semibold text-ink mb-6">
            More from {story.author?.displayName}
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {moreFromAuthor.map((item) => (
              <StoryCard key={item.id} story={item} variant="compact" />
            ))}
          </div>
        </section>
      )}

      <ShareModal isOpen={shareOpen} onClose={() => setShareOpen(false)} story={story} />
    </article>
  );
}
