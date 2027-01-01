import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, MessageCircle, Bookmark, Clock, Mic, Users } from 'lucide-react';
import Avatar from './Avatar';
import { formatCount, formatDate } from '../lib/utils';

export default function StoryCard({ story, variant = 'default', onLike, onBookmark }) {
  if (!story) return null;

  const storyUrl = `/story/${story.slug}`;
  const toneClass = `tone-${story.coverTone || 'amber'}`;

  if (variant === 'compact') {
    return (
      <article className="group flex flex-col justify-between rounded-2xl border border-line bg-surface p-5 transition-all hover:-translate-y-0.5 hover:shadow-card">
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <Link
              to={`/profile/${story.author?.username}`}
              className="flex items-center gap-2 text-xs font-medium text-muted hover:text-ink transition-colors"
            >
              <Avatar user={story.author} size="xs" />
              <span className="truncate max-w-[140px]">@{story.author?.username}</span>
            </Link>
            <Link
              to={`/explore?category=${story.category?.slug}`}
              className="rounded-full bg-elevated px-2.5 py-0.5 text-[11px] font-medium text-muted hover:text-accent transition-colors"
            >
              {story.category?.name}
            </Link>
          </div>
          <Link to={storyUrl} className="block">
            <h3 className="font-display text-lg font-semibold leading-snug text-ink group-hover:text-accent transition-colors line-clamp-2">
              {story.title}
            </h3>
            <p className="mt-2 text-sm text-muted line-clamp-2 leading-relaxed">
              {story.description}
            </p>
          </Link>
        </div>
        <div className="mt-4 pt-3 border-t border-line/70 flex items-center justify-between text-xs text-muted">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Heart className={`h-3.5 w-3.5 ${story.isLiked ? 'fill-accent text-accent' : ''}`} />
              {formatCount(story.likesCount)}
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageCircle className="h-3.5 w-3.5" />
              {formatCount(story.commentsCount)}
            </span>
            {story.voiceNoteUrl && (
              <span
                className="inline-flex items-center gap-1 text-accent"
                title="Includes a voice note"
              >
                <Mic className="h-3.5 w-3.5" />
                Voice
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {story.readingTime} min
          </span>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
      {/* Editorial tinted banner */}
      <Link to={storyUrl} className={`relative block h-36 ${toneClass} p-5 flex flex-col justify-between overflow-hidden`}>
        <div className="flex items-center justify-between relative z-10">
          <span className="rounded-full bg-surface/85 backdrop-blur-sm px-3 py-1 text-[11px] font-semibold tracking-wide text-ink shadow-sm inline-flex items-center gap-1">
            {story.visibility === 'community' && <Users className="h-3 w-3 text-accent" />}
            {story.visibility === 'community' ? 'Community' : story.category?.name}
          </span>
          <div className="flex items-center gap-1.5">
            {story.voiceNoteUrl && (
              <span
                className="rounded-full bg-accent text-white px-2.5 py-1 text-[11px] font-semibold inline-flex items-center gap-1 shadow-sm"
                title="Includes an author voice note"
              >
                <Mic className="h-3 w-3" />
                Voice
              </span>
            )}
            <span className="rounded-full bg-surface/75 backdrop-blur-sm px-2.5 py-1 text-[11px] font-medium text-muted inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {story.readingTime} min read
            </span>
          </div>
        </div>
        <p className="font-display italic text-sm text-ink/70 line-clamp-2 relative z-10 pr-4">
          “{story.description?.slice(0, 96)}{story.description?.length > 96 ? '…' : ''}”
        </p>
        <div className="absolute -bottom-8 -right-6 font-display text-[110px] leading-none text-ink/[0.04] select-none pointer-events-none">
          “
        </div>
      </Link>

      {/* Content */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2.5 mb-3">
          <Link to={`/profile/${story.author?.username}`} className="flex items-center gap-2.5 group/author min-w-0">
            <Avatar user={story.author} size="sm" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink truncate group-hover/author:text-accent transition-colors">
                {story.author?.displayName || story.author?.username}
              </p>
              <p className="text-[11px] text-muted truncate">
                @{story.author?.username} · {formatDate(story.publishedAt)}
              </p>
            </div>
          </Link>
        </div>

        <Link to={storyUrl} className="block flex-1">
          <h3 className="font-display text-xl font-semibold leading-snug text-ink group-hover:text-accent transition-colors line-clamp-2">
            {story.title}
          </h3>
          <p className="mt-2 text-sm text-muted leading-relaxed line-clamp-3">
            {story.description}
          </p>
        </Link>

        {story.tags?.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {story.tags.slice(0, 3).map((tag) => (
              <Link
                key={tag}
                to={`/explore?tag=${encodeURIComponent(tag)}`}
                className="rounded-md bg-elevated px-2 py-0.5 text-[11px] font-medium text-muted hover:text-ink transition-colors"
              >
                #{tag}
              </Link>
            ))}
          </div>
        )}

        {/* Footer actions */}
        <div className="mt-4 pt-3.5 border-t border-line/70 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onLike?.(story)}
              className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                story.isLiked ? 'text-accent' : 'text-muted hover:text-accent'
              }`}
              aria-label={story.isLiked ? 'Unlike story' : 'Like story'}
            >
              <Heart className={`h-4 w-4 ${story.isLiked ? 'fill-accent' : ''}`} />
              <span>{formatCount(story.likesCount)}</span>
            </button>
            <Link
              to={`${storyUrl}#comments`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              <span>{formatCount(story.commentsCount)}</span>
            </Link>
          </div>
          <button
            type="button"
            onClick={() => onBookmark?.(story)}
            className={`rounded-full p-1.5 transition-colors ${
              story.isBookmarked
                ? 'text-accent bg-accent-soft'
                : 'text-muted hover:text-ink hover:bg-elevated'
            }`}
            aria-label={story.isBookmarked ? 'Remove bookmark' : 'Bookmark story'}
            title={story.isBookmarked ? 'Saved' : 'Save for later'}
          >
            <Bookmark className={`h-4 w-4 ${story.isBookmarked ? 'fill-accent' : ''}`} />
          </button>
        </div>
      </div>
    </article>
  );
}
