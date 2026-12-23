import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StoryCard from '../components/StoryCard';
import Avatar from '../components/Avatar';
import { StoryCardSkeleton } from '../components/LoadingSkeleton';

const SORTS = [
  { value: 'popular', label: 'Most Popular' },
  { value: 'recent', label: 'Most Recent' },
  { value: 'liked', label: 'Most Liked' },
  { value: 'commented', label: 'Most Commented' },
];

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const initialQ = searchParams.get('q') || '';
  const initialCat = searchParams.get('category') || 'all';
  const initialTag = searchParams.get('tag') || '';
  const initialSort = searchParams.get('sort') || 'recent';

  const [inputQ, setInputQ] = useState(initialQ);
  const [categories, setCategories] = useState([]);
  const [stories, setStories] = useState([]);
  const [matchingWriters, setMatchingWriters] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setInputQ(initialQ);
  }, [initialQ]);

  useEffect(() => {
    api.categories().then((d) => setCategories(d.categories || [])).catch(() => {});
  }, []);

  const fetchStories = useCallback(async () => {
    setLoading(true);
    try {
      const [data, writersData] = await Promise.all([
        api.stories({
          q: initialQ,
          category: initialCat !== 'all' ? initialCat : '',
          tag: initialTag,
          sort: initialSort,
        }),
        initialQ.trim() ? api.writers(initialQ.trim()) : Promise.resolve({ writers: [] }),
      ]);
      setStories(data.stories || []);
      setTotal(data.total || 0);
      setMatchingWriters(writersData.writers || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [initialQ, initialCat, initialTag, initialSort, showToast]);

  useEffect(() => {
    fetchStories();
  }, [fetchStories, isAuthenticated]);

  const updateParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (!v || v === 'all') next.delete(k);
      else next.set(k, v);
    });
    setSearchParams(next);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    updateParams({ q: inputQ.trim() });
  };

  const clearAll = () => {
    setInputQ('');
    setSearchParams({});
  };

  const handleLike = async (story) => {
    if (!isAuthenticated) {
      showToast('Sign in to like stories.', 'info');
      navigate('/auth');
      return;
    }
    try {
      const res = await api.toggleLike(story.id);
      setStories((prev) =>
        prev.map((s) => (s.id === story.id ? { ...s, isLiked: res.liked, likesCount: res.likesCount } : s))
      );
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleBookmark = async (story) => {
    if (!isAuthenticated) {
      showToast('Sign in to bookmark stories.', 'info');
      navigate('/auth');
      return;
    }
    try {
      const res = await api.toggleBookmark(story.id);
      setStories((prev) =>
        prev.map((s) => (s.id === story.id ? { ...s, isBookmarked: res.bookmarked } : s))
      );
      showToast(res.bookmarked ? 'Saved to bookmarks.' : 'Removed from bookmarks.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleFollowWriter = async (writer) => {
    if (!isAuthenticated) {
      showToast('Sign in to follow writers.', 'info');
      navigate('/auth');
      return;
    }
    try {
      const res = await api.toggleFollow(writer.username);
      setMatchingWriters((prev) =>
        prev.map((w) =>
          w.id === writer.id
            ? { ...w, isFollowing: res.following, followersCount: res.followersCount }
            : w
        )
      );
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const hasFilters = Boolean(initialQ || (initialCat && initialCat !== 'all') || initialTag);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-2xl mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">
          Explore SoulScript
        </h1>
        <p className="mt-2 text-sm sm:text-base text-muted">
          Search across titles, story text, authors, genres, and community tags.
        </p>
      </div>

      {/* Search + Controls */}
      <div className="rounded-3xl border border-line bg-surface p-5 sm:p-6 shadow-card mb-8 space-y-5">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
            <input
              type="search"
              value={inputQ}
              onChange={(e) => setInputQ(e.target.value)}
              placeholder="Try 'rain', 'mystery', '@elena_vance', or a phrase from a story..."
              className="w-full rounded-full border border-line bg-paper pl-11 pr-4 py-3 text-sm text-ink placeholder:text-muted/80 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover transition-colors shrink-0"
          >
            Search
          </button>
        </form>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2 border-t border-line/70">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <SlidersHorizontal className="h-4 w-4 text-muted shrink-0 mr-1" />
            <select
              value={initialCat}
              onChange={(e) => updateParams({ category: e.target.value })}
              className="rounded-full border border-line bg-paper px-4 py-2 text-xs font-medium text-ink focus:border-accent focus:outline-none"
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>

            {initialTag && (
              <button
                onClick={() => updateParams({ tag: '' })}
                className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent"
              >
                #{initialTag}
                <X className="h-3 w-3" />
              </button>
            )}

            {hasFilters && (
              <button
                onClick={clearAll}
                className="text-xs font-medium text-muted hover:text-ink underline underline-offset-2 ml-2 shrink-0"
              >
                Clear filters
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {SORTS.map((s) => (
              <button
                key={s.value}
                onClick={() => updateParams({ sort: s.value })}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  initialSort === s.value
                    ? 'bg-ink text-paper'
                    : 'bg-elevated text-muted hover:text-ink'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Matching Writers (shown when searching by username or name) */}
      {initialQ.trim() && matchingWriters.length > 0 && (
        <section className="mb-10">
          <h2 className="font-display text-2xl font-semibold text-ink mb-4">
            Writers matching “{initialQ}”
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {matchingWriters.map((writer) => (
              <div
                key={writer.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card hover:border-accent/60 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/profile/${writer.username}`)}
                  className="flex items-center gap-3 min-w-0 text-left flex-1 group"
                >
                  <Avatar user={writer} size="md" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink truncate group-hover:text-accent">
                      {writer.displayName}
                    </p>
                    <p className="text-xs text-accent truncate">@{writer.username}</p>
                    <p className="text-[11px] text-muted mt-0.5">
                      {writer.storiesCount} {writer.storiesCount === 1 ? 'story' : 'stories'} ·{' '}
                      {writer.followersCount} followers
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleFollowWriter(writer)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    writer.isFollowing
                      ? 'border border-line bg-elevated text-ink'
                      : 'bg-ink text-paper hover:bg-accent hover:text-white'
                  }`}
                >
                  {writer.isFollowing ? 'Following' : 'Follow'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Results Header */}
      <div className="flex items-center justify-between mb-6">
        <p className="text-sm text-muted">
          Showing <span className="font-semibold text-ink">{total}</span>{' '}
          {total === 1 ? 'story' : 'stories'}
          {initialQ ? (
            <>
              {' '}
              for <span className="font-semibold text-ink">“{initialQ}”</span>
            </>
          ) : null}
        </p>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <StoryCardSkeleton key={i} />
          ))}
        </div>
      ) : stories.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line bg-surface p-12 text-center">
          <h3 className="font-display text-2xl font-semibold text-ink">No matching stories yet</h3>
          <p className="mt-2 text-sm text-muted max-w-md mx-auto">
            Try a different keyword, browse another genre, or clear your filters to see every
            published piece.
          </p>
          <button
            onClick={clearAll}
            className="mt-5 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            Reset search
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {stories.map((story) => (
            <StoryCard
              key={story.id}
              story={story}
              onLike={handleLike}
              onBookmark={handleBookmark}
            />
          ))}
        </div>
      )}
    </div>
  );
}
