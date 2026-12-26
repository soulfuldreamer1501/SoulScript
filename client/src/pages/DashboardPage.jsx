import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PenLine,
  BookOpen,
  FileText,
  Bookmark,
  Heart,
  Users,
  Check,
  Sparkles,
  ArrowRight,
  Clock,
  Trash2,
  X,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AvatarUploader from '../components/AvatarUploader';
import FollowListModal from '../components/FollowListModal';
import { PageLoader } from '../components/LoadingSkeleton';
import { formatDate } from '../lib/utils';

export default function DashboardPage() {
  const { user, updateUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [published, setPublished] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [stats, setStats] = useState({ followersCount: 0, followingCount: 0, totalLikes: 0 });
  const [loading, setLoading] = useState(true);

  // Quick name / handle form
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [followModal, setFollowModal] = useState(null); // null | 'followers' | 'following'
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!user?.username) return;
    setLoading(true);
    try {
      const [mineRes, bmRes, profileRes] = await Promise.all([
        api.myStories(),
        api.myBookmarks(),
        api.profile(user.username),
      ]);
      setPublished(mineRes.published || []);
      setDrafts(mineRes.drafts || []);
      setBookmarks(bmRes.stories || []);
      setStats({
        followersCount: profileRes.profile?.followersCount || 0,
        followingCount: profileRes.profile?.followingCount || 0,
        totalLikes: profileRes.profile?.totalLikes || 0,
      });
    } catch (err) {
      showToast(err.message || 'Could not load dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user?.username, showToast]);

  useEffect(() => {
    setDisplayName(user?.displayName || '');
    setUsername(user?.username || '');
    setBio(user?.bio || '');
    loadDashboard();
  }, [user?.displayName, user?.username, user?.bio, loadDashboard]);

  const handleSaveIdentity = async (e) => {
    e.preventDefault();
    if (!displayName.trim()) {
      showToast('Please enter your name.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await api.updateProfile({
        displayName: displayName.trim(),
        username: username.trim(),
        bio: bio.trim(),
        avatarUrl: user?.avatarUrl || '',
        likesPublic: user?.likesPublic,
        bookmarksPublic: user?.bookmarksPublic,
      });
      updateUser(res.user);
      showToast('Your writer profile is saved!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (confirmText.trim().toUpperCase() !== 'DELETE') return;
    setDeletingAccount(true);
    try {
      await api.deleteAccount();
      localStorage.removeItem('soulscript_verify_poll');
      localStorage.removeItem('soulscript_verify_email');
      await logout();
      setDeleteOpen(false);
      showToast('Your account has been permanently deleted.', 'info');
      navigate('/', { replace: true });
    } catch (err) {
      showToast(err.message || 'Could not delete account.', 'error');
    } finally {
      setDeletingAccount(false);
    }
  };

  if (loading) return <PageLoader />;

  const statCards = [
    { label: 'Published', value: published.length, icon: BookOpen, onClick: null },
    { label: 'Drafts', value: drafts.length, icon: FileText, onClick: null },
    { label: 'Followers', value: stats.followersCount, icon: Users, onClick: () => setFollowModal('followers') },
    { label: 'Following', value: stats.followingCount, icon: Heart, onClick: () => setFollowModal('following') },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12 sm:px-6 lg:px-8 space-y-10">
      {/* Personal Welcome Hero */}
      <section className="rounded-3xl border border-line bg-surface p-6 sm:p-10 shadow-card flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-5">
          <AvatarUploader user={user} size="xl" showLabel />
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-accent mb-2">
              <Sparkles className="h-3 w-3" />
              Writer Dashboard
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">
              Welcome, {user?.displayName || user?.username}
            </h1>
            <p className="text-sm text-muted mt-1">
              @{user?.username} · Ready to put a new story into the world?
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <Link
            to="/write"
            className="flex-1 lg:flex-none inline-flex items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover transition-colors shadow-sm"
          >
            <PenLine className="h-4 w-4" />
            Write a Story
          </Link>
          <Link
            to={`/profile/${user?.username}`}
            className="flex-1 lg:flex-none inline-flex items-center justify-center gap-2 rounded-full border border-line bg-paper px-5 py-3 text-sm font-medium text-ink hover:border-accent hover:text-accent transition-colors"
          >
            View Public Profile
          </Link>
        </div>
      </section>

      {/* Quick Stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          const Comp = card.onClick ? 'button' : 'div';
          return (
            <Comp
              key={card.label}
              type={card.onClick ? 'button' : undefined}
              onClick={card.onClick || undefined}
              className={`rounded-2xl border border-line bg-surface p-5 shadow-card flex items-center justify-between text-left ${
                card.onClick ? 'hover:border-accent hover:-translate-y-0.5 transition-all cursor-pointer' : ''
              }`}
            >
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted">
                  {card.label}
                </p>
                <p className="mt-1 font-display text-3xl font-semibold text-ink">
                  {card.value}
                </p>
                {card.onClick && (
                  <p className="text-[11px] font-medium text-accent mt-0.5">View list →</p>
                )}
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <Icon className="h-5 w-5" />
              </div>
            </Comp>
          );
        })}
      </section>

      {/* Main Split: Set Your Name & Bio + Drafts/Published */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Personalize Name & Writer Handle + Account Settings */}
        <section className="lg:col-span-5 space-y-6 h-fit">
          <div className="rounded-3xl border border-line bg-surface p-6 sm:p-7 shadow-card">
          <h2 className="font-display text-2xl font-semibold text-ink">
            Your Writer Identity
          </h2>
          <p className="text-sm text-muted mt-1 mb-5">
            Set the name and username readers will see on your stories.
          </p>

          <form onSubmit={handleSaveIdentity} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                Your Name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Ananya Sharma"
                className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                Username
              </label>
              <div className="flex items-center rounded-xl border border-line bg-paper px-3.5 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
                <span className="text-sm text-muted select-none">@</span>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="your_username"
                  className="w-full bg-transparent py-2.5 pl-1 text-sm text-ink focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                Short Bio (optional)
              </label>
              <textarea
                rows={3}
                maxLength={400}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="A sentence about what you love to write..."
                className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink py-2.5 text-sm font-semibold text-paper hover:bg-accent hover:text-white disabled:opacity-50 transition-colors"
            >
              <Check className="h-4 w-4" />
              {savingProfile ? 'Saving…' : 'Save Name & Details'}
            </button>
          </form>
          </div>

          {/* Account Settings / Danger Zone */}
          <div className="rounded-3xl border border-rose-500/25 bg-surface p-6 shadow-card space-y-3">
            <h3 className="font-display text-xl font-semibold text-ink">Account Settings</h3>
            <p className="text-xs text-muted leading-relaxed">
              Permanently delete your SoulScript account, profile photo, stories, comments, likes,
              and bookmarks. This action cannot be undone.
            </p>
            <button
              type="button"
              onClick={() => {
                setConfirmText('');
                setDeleteOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-full border border-rose-500/40 px-4 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Account
            </button>
          </div>
        </section>

        {/* Right: Drafts, Published & Bookmarks */}
        <section className="lg:col-span-7 space-y-6">
          {/* Drafts */}
          <div className="rounded-3xl border border-line bg-surface p-6 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl font-semibold text-ink">
                Your Drafts ({drafts.length})
              </h2>
              <Link
                to="/write"
                className="text-xs font-semibold text-accent hover:underline inline-flex items-center gap-1"
              >
                New story
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {drafts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line bg-paper/60 p-6 text-center">
                <p className="text-sm text-muted">
                  No drafts in progress yet. Start writing whenever inspiration strikes.
                </p>
                <Link
                  to="/write"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
                >
                  <PenLine className="h-3.5 w-3.5" />
                  Start your first draft
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {drafts.slice(0, 4).map((draft) => (
                  <Link
                    key={draft.id}
                    to={`/write?edit=${draft.id}`}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-paper p-4 hover:border-accent transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-lg font-semibold text-ink truncate">
                        {draft.title}
                      </p>
                      <p className="text-xs text-muted flex items-center gap-2 mt-0.5">
                        <Clock className="h-3 w-3" />
                        Updated {formatDate(draft.updatedAt)} · {draft.readingTime} min read
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-accent">
                      Continue →
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Published Stories */}
          <div className="rounded-3xl border border-line bg-surface p-6 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl font-semibold text-ink">
                Published Stories ({published.length})
              </h2>
              {published.length > 0 && (
                <Link
                  to={`/profile/${user?.username}`}
                  className="text-xs font-semibold text-accent hover:underline"
                >
                  View all →
                </Link>
              )}
            </div>

            {published.length === 0 ? (
              <p className="text-sm text-muted py-2">
                Once you publish a story, it will appear here with likes, reads, and comments.
              </p>
            ) : (
              <div className="space-y-3">
                {published.slice(0, 4).map((story) => (
                  <div
                    key={story.id}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-paper p-4"
                  >
                    <Link to={`/story/${story.slug}`} className="min-w-0 flex-1 group">
                      <p className="font-display text-lg font-semibold text-ink truncate group-hover:text-accent">
                        {story.title}
                      </p>
                      <p className="text-xs text-muted mt-0.5">
                        {story.category?.name} · {story.likesCount} likes · {story.commentsCount} comments
                      </p>
                    </Link>
                    <Link
                      to={`/write?edit=${story.id}`}
                      className="shrink-0 rounded-full border border-line px-3 py-1 text-xs font-medium text-ink hover:border-accent hover:text-accent"
                    >
                      Edit
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Saved Bookmarks */}
          <div className="rounded-3xl border border-line bg-surface p-6 shadow-card">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-xl font-semibold text-ink flex items-center gap-2">
                <Bookmark className="h-4 w-4 text-accent" />
                Saved Bookmarks ({bookmarks.length})
              </h2>
              <Link to="/bookmarks" className="text-xs font-semibold text-accent hover:underline">
                Open list →
              </Link>
            </div>
            {bookmarks.length === 0 ? (
              <p className="text-sm text-muted">
                Bookmark any story while reading to keep it in your dashboard.
              </p>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {bookmarks.slice(0, 4).map((story) => (
                  <Link
                    key={story.id}
                    to={`/story/${story.slug}`}
                    className="rounded-xl border border-line bg-paper p-3 hover:border-accent transition-colors"
                  >
                    <p className="text-sm font-semibold text-ink line-clamp-1">{story.title}</p>
                    <p className="text-[11px] text-muted mt-0.5">by @{story.author?.username}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <FollowListModal
        isOpen={Boolean(followModal)}
        onClose={() => setFollowModal(null)}
        username={user?.username}
        mode={followModal || 'followers'}
        onCountsChanged={loadDashboard}
      />

      {/* Delete Account Confirmation Modal */}
      {deleteOpen && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          onClick={() => !deletingAccount && setDeleteOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-up w-full max-w-md rounded-3xl border border-line bg-surface p-7 shadow-lift space-y-4 relative"
          >
            <button
              type="button"
              disabled={deletingAccount}
              onClick={() => setDeleteOpen(false)}
              className="absolute top-4 right-4 rounded-full p-2 text-muted hover:bg-elevated hover:text-ink"
              aria-label="Cancel"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
              <AlertTriangle className="h-6 w-6" />
            </div>

            <div className="text-center">
              <h3 className="font-display text-2xl font-semibold text-ink">
                Delete your account?
              </h3>
              <p className="mt-2 text-sm text-muted leading-relaxed">
                This will permanently remove <span className="font-semibold text-ink">@{user?.username}</span> along with all published stories, drafts, comments, likes, followers, and saved bookmarks.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted mb-1.5">
                Type <span className="text-rose-600 dark:text-rose-400">DELETE</span> to confirm
              </label>
              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="DELETE"
                className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setDeleteOpen(false)}
                className="rounded-full px-4 py-2 text-sm font-medium text-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingAccount || confirmText.trim().toUpperCase() !== 'DELETE'}
                onClick={handleDeleteAccount}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-40 transition-colors"
              >
                <Trash2 className="h-4 w-4" />
                {deletingAccount ? 'Deleting…' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
