import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../context/ToastContext';
import StoryCard from '../components/StoryCard';
import { PageLoader } from '../components/LoadingSkeleton';

export default function BookmarksPage() {
  const { showToast } = useToast();
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api.myBookmarks();
      setStories(res.stories || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleBookmark = async (story) => {
    try {
      await api.toggleBookmark(story.id);
      setStories((prev) => prev.filter((s) => s.id !== story.id));
      showToast('Removed from bookmarks.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleLike = async (story) => {
    try {
      const res = await api.toggleLike(story.id);
      setStories((prev) =>
        prev.map((s) =>
          s.id === story.id ? { ...s, isLiked: res.liked, likesCount: res.likesCount } : s
        )
      );
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 mb-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <Bookmark className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">
            Saved Bookmarks
          </h1>
          <p className="text-sm text-muted">
            Your private reading list of stories to return to whenever you have a quiet moment.
          </p>
        </div>
      </div>

      {stories.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line bg-surface p-12 text-center">
          <h3 className="font-display text-2xl font-semibold text-ink">Your reading list is empty</h3>
          <p className="mt-2 text-sm text-muted max-w-md mx-auto">
            Tap the bookmark icon on any story card or reading page to save it here for later.
          </p>
          <Link
            to="/explore"
            className="mt-6 inline-flex rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            Discover stories
          </Link>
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
