import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Flame,
  Clock,
  Heart,
  Sparkles,
  Search,
  PenLine,
  Users,
  Hash,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StoryCard from '../components/StoryCard';
import Avatar from '../components/Avatar';
import { StoryCardSkeleton } from '../components/LoadingSkeleton';
import { formatCount } from '../lib/utils';

export default function HomePage() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [feed, setFeed] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState('trending');

  const loadData = useCallback(async () => {
    try {
      const [feedData, catData] = await Promise.all([api.feed(), api.categories()]);
      setFeed(feedData);
      setCategories(catData.categories || []);
    } catch (err) {
      showToast(err.message || 'Could not load stories.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData, isAuthenticated]);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
  };

  const updateStoryInFeed = (storyId, updater) => {
    setFeed((prev) => {
      if (!prev) return prev;
      const mapList = (list) => list.map((s) => (s.id === storyId ? updater(s) : s));
      return {
        ...prev,
        trending: mapList(prev.trending),
        recent: mapList(prev.recent),
        mostLiked: mapList(prev.mostLiked),
        recommended: mapList(prev.recommended),
      };
    });
  };

  const handleLike = async (story) => {
    if (!isAuthenticated) {
      showToast('Sign in to like stories and support writers.', 'info');
      navigate('/auth');
      return;
    }
    try {
      const res = await api.toggleLike(story.id);
      updateStoryInFeed(story.id, (s) => ({
        ...s,
        isLiked: res.liked,
        likesCount: res.likesCount,
      }));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleBookmark = async (story) => {
    if (!isAuthenticated) {
      showToast('Sign in to bookmark stories for later reading.', 'info');
      navigate('/auth');
      return;
    }
    try {
      const res = await api.toggleBookmark(story.id);
      updateStoryInFeed(story.id, (s) => ({ ...s, isBookmarked: res.bookmarked }));
      showToast(res.bookmarked ? 'Saved to your bookmarks.' : 'Removed from bookmarks.', 'success');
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
      setFeed((prev) => ({
        ...prev,
        popularWriters: prev.popularWriters.map((w) =>
          w.id === writer.id
            ? { ...w, isFollowing: res.following, followersCount: res.followersCount }
            : w
        ),
      }));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const tabStories =
    activeTab === 'trending'
      ? feed?.trending || []
      : activeTab === 'recent'
      ? feed?.recent || []
      : feed?.mostLiked || [];

  const leadStory = feed?.trending?.[0];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-12">
      {/* Editorial Hero */}
      <section className="pt-10 pb-12 md:pt-16 md:pb-16 border-b border-line">
        <div className="grid gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 space-y-6 animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-muted shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              <span>A social home for fiction, poetry & honest memories</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-ink leading-[1.08]">
              Stories written from the heart,{' '}
              <span className="italic text-accent">shared with the world.</span>
            </h1>

            <p className="max-w-xl text-base sm:text-lg text-muted leading-relaxed">
              Publish your imagination, discover unforgettable voices across thirteen genres, and
              build a thoughtful community of readers who care about every word.
            </p>

            {/* Search bar */}
            <form
              onSubmit={handleSearch}
              className="flex flex-col sm:flex-row gap-2.5 max-w-xl pt-1"
            >
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search stories, authors, moods, or #tags..."
                  className="w-full rounded-full border border-line bg-surface pl-11 pr-4 py-3 text-sm text-ink placeholder:text-muted/80 shadow-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                />
              </div>
              <button
                type="submit"
                className="rounded-full bg-ink px-6 py-3 text-sm font-medium text-paper hover:opacity-90 transition-opacity shrink-0"
              >
                Explore
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/write"
                className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover transition-colors shadow-sm"
              >
                <PenLine className="h-4 w-4" />
                Start writing
              </Link>
              <Link
                to="/categories"
                className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-5 py-3 text-sm font-medium text-ink hover:border-accent hover:text-accent transition-colors"
              >
                Browse genres
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Spotlight Featured Story */}
          <div className="lg:col-span-5">
            {leadStory ? (
              <div className="animate-fade-up rounded-3xl border border-line bg-surface p-6 sm:p-7 shadow-lift">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
                    <Flame className="h-3.5 w-3.5" />
                    Editor’s Spotlight
                  </span>
                  <span className="rounded-full bg-elevated px-3 py-1 text-[11px] font-medium text-muted">
                    {leadStory.category?.name}
                  </span>
                </div>
                <Link to={`/story/${leadStory.slug}`} className="group block">
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink leading-snug group-hover:text-accent transition-colors">
                    {leadStory.title}
                  </h2>
                  <p className="mt-3 text-sm sm:text-base text-muted leading-relaxed line-clamp-4 font-reading">
                    {leadStory.description}
                  </p>
                </Link>
                <div className="mt-6 pt-4 border-t border-line flex items-center justify-between gap-3">
                  <Link
                    to={`/profile/${leadStory.author?.username}`}
                    className="flex items-center gap-2.5 group/a"
                  >
                    <Avatar user={leadStory.author} size="sm" />
                    <div>
                      <p className="text-xs font-semibold text-ink group-hover/a:text-accent">
                        {leadStory.author?.displayName}
                      </p>
                      <p className="text-[11px] text-muted">
                        {leadStory.readingTime} min read · {formatCount(leadStory.likesCount)} likes
                      </p>
                    </div>
                  </Link>
                  <Link
                    to={`/story/${leadStory.slug}`}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline"
                  >
                    Read
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="rounded-3xl border border-line bg-surface p-8 h-72 animate-pulse" />
            )}
          </div>
        </div>
      </section>

      {/* Categories Strip */}
      <section className="py-7 border-b border-line">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <Link
            to="/explore"
            className="shrink-0 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-paper hover:opacity-90 transition-opacity"
          >
            All genres
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              to={`/explore?category=${cat.slug}`}
              className="shrink-0 rounded-full border border-line bg-surface px-4 py-2 text-xs font-medium text-ink hover:border-accent hover:text-accent transition-colors"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </section>

      {/* Primary Discovery Tabs: Trending / Recently Published / Most Liked */}
      <section className="pt-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-3xl font-semibold text-ink">Discover stories</h2>
            <p className="text-sm text-muted mt-1">
              Hand-picked moods and voices from across the SoulScript community.
            </p>
          </div>

          <div className="inline-flex rounded-full border border-line bg-surface p-1 self-start sm:self-auto">
            {[
              { id: 'trending', label: 'Trending', icon: Flame },
              { id: 'recent', label: 'Recent', icon: Clock },
              { id: 'liked', label: 'Most Liked', icon: Heart },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-accent text-white shadow-sm'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <StoryCardSkeleton key={i} />)
            : tabStories.map((story) => (
                <StoryCard
                  key={story.id}
                  story={story}
                  onLike={handleLike}
                  onBookmark={handleBookmark}
                />
              ))}
        </div>

        <div className="mt-8 text-center">
          <Link
            to={`/explore?sort=${activeTab === 'trending' ? 'popular' : activeTab}`}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-6 py-2.5 text-sm font-medium text-ink hover:border-accent hover:text-accent transition-colors"
          >
            View all stories
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Recommended + Popular Writers Sidebar Grid */}
      <section className="mt-16 pt-12 border-t border-line grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink">
                Recommended for you
              </h2>
              <p className="text-sm text-muted mt-1">Short, resonant reads worth finishing tonight.</p>
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {(feed?.recommended || []).map((story) => (
              <StoryCard key={story.id} story={story} variant="compact" />
            ))}
          </div>
        </div>

        <aside className="lg:col-span-4 space-y-8">
          {/* Popular Writers */}
          <div className="rounded-3xl border border-line bg-surface p-6 shadow-card">
            <div className="flex items-center gap-2 mb-5">
              <Users className="h-4 w-4 text-accent" />
              <h3 className="font-display text-xl font-semibold text-ink">Popular writers</h3>
            </div>
            <div className="space-y-4">
              {(feed?.popularWriters || []).map((writer) => (
                <div key={writer.id} className="flex items-center justify-between gap-3">
                  <Link
                    to={`/profile/${writer.username}`}
                    className="flex items-center gap-3 min-w-0 group"
                  >
                    <Avatar user={writer} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink truncate group-hover:text-accent transition-colors">
                        {writer.displayName}
                      </p>
                      <p className="text-xs text-muted truncate">
                        {writer.storiesCount} {writer.storiesCount === 1 ? 'story' : 'stories'} ·{' '}
                        {writer.followersCount} followers
                      </p>
                    </div>
                  </Link>
                  <button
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
          </div>

          {/* Popular Tags */}
          {feed?.popularTags?.length > 0 && (
            <div className="rounded-3xl border border-line bg-surface p-6 shadow-card">
              <div className="flex items-center gap-2 mb-4">
                <Hash className="h-4 w-4 text-accent" />
                <h3 className="font-display text-xl font-semibold text-ink">Trending tags</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {feed.popularTags.map(({ tag }) => (
                  <Link
                    key={tag}
                    to={`/explore?tag=${encodeURIComponent(tag)}`}
                    className="rounded-full border border-line bg-paper px-3 py-1.5 text-xs font-medium text-ink hover:border-accent hover:text-accent transition-colors"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </section>
    </div>
  );
}
