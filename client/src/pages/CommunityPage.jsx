import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Users,
  Search,
  Lock,
  Check,
  X,
  UserPlus,
  Clock,
  Sparkles,
  PenLine,
  Pencil,
  Trash2,
  UserMinus,
  BookOpen,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/Avatar';
import StoryCard from '../components/StoryCard';
import { PageLoader } from '../components/LoadingSkeleton';
import { timeAgo } from '../lib/utils';

export default function CommunityPage() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get('tab') || (isAuthenticated ? 'feed' : 'discover');
  const [tab, setTab] = useState(initialTab); // feed | discover | mine

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [allCommunities, setAllCommunities] = useState([]);
  const [mineData, setMineData] = useState({
    myCommunity: null,
    pendingRequests: [],
    members: [],
    joinedCommunities: [],
    pendingCommunities: [],
    feed: [],
  });

  // Create / Edit community form
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');

  const loadAll = useCallback(async (q = '') => {
    try {
      const [listRes, mineRes] = await Promise.all([
        api.communities(q),
        isAuthenticated ? api.myCommunityData() : Promise.resolve(null),
      ]);
      setAllCommunities(listRes?.communities || []);
      if (mineRes) {
        setMineData(mineRes);
        if (mineRes.myCommunity) {
          setName(mineRes.myCommunity.name);
          setDescription(mineRes.myCommunity.description || '');
        }
      }
    } catch (err) {
      showToast(err.message || 'Could not load communities.', 'error');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab && ['feed', 'discover', 'mine'].includes(paramTab)) {
      setTab(paramTab);
    }
  }, [searchParams]);

  const switchTab = (nextTab) => {
    setTab(nextTab);
    setSearchParams({ tab: nextTab }, { replace: true });
  };

  const handleSearch = (e) => {
    e.preventDefault();
    loadAll(search.trim());
  };

  const handleCreateOrUpdate = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/auth?next=/community');
      return;
    }
    setSaving(true);
    try {
      if (mineData.myCommunity) {
        await api.updateCommunity({ name: name.trim(), description: description.trim() });
        showToast('Community updated!', 'success');
        setEditing(false);
      } else {
        await api.createCommunity({ name: name.trim(), description: description.trim() });
        showToast('Your community is live!', 'success');
      }
      await loadAll(search.trim());
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRequestJoin = async (community) => {
    if (!isAuthenticated) {
      showToast('Sign in to request joining a community.', 'info');
      navigate('/auth?next=/community');
      return;
    }
    setBusyId(community.id);
    try {
      await api.requestJoinCommunity(community.id);
      showToast(`Join request sent to ${community.name}!`, 'success');
      await loadAll(search.trim());
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId('');
    }
  };

  const handleLeave = async (community) => {
    setBusyId(community.id);
    try {
      await api.leaveCommunity(community.id);
      showToast(
        community.membershipStatus === 'pending'
          ? 'Join request cancelled.'
          : `Left ${community.name}.`,
        'info'
      );
      await loadAll(search.trim());
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId('');
    }
  };

  const handleRespond = async (userId, action) => {
    setBusyId(userId);
    try {
      await api.respondCommunityRequest(userId, action);
      showToast(
        action === 'approve' ? 'Member approved!' : 'Removed from community.',
        action === 'approve' ? 'success' : 'info'
      );
      await loadAll(search.trim());
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId('');
    }
  };

  const handleDeleteCommunity = async () => {
    if (
      !window.confirm(
        'Delete your community permanently? All members, pending requests, and community-only stories will also be deleted.'
      )
    ) {
      return;
    }
    setSaving(true);
    try {
      await api.deleteCommunity();
      setName('');
      setDescription('');
      setEditing(false);
      showToast('Community deleted.', 'info');
      await loadAll(search.trim());
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader />;

  const pendingCount = mineData.pendingRequests?.length || 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent mb-3">
            <Users className="h-3.5 w-3.5" />
            Writer Communities
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">
            Community
          </h1>
          <p className="mt-1.5 text-sm text-muted max-w-xl">
            Start your own inner circle, approve join requests, and share private stories with the
            people you choose.
          </p>
        </div>

        <Link
          to="/write?visibility=community"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover transition-colors shadow-sm shrink-0"
        >
          <PenLine className="h-4 w-4" />
          Share to Community
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-line pb-3 mb-8">
        <button
          type="button"
          onClick={() => switchTab('feed')}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium shrink-0 transition-colors ${
            tab === 'feed' ? 'bg-ink text-paper' : 'text-muted hover:text-ink hover:bg-elevated'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          <span>Circle Feed</span>
          {mineData.feed.length > 0 && (
            <span className="text-xs opacity-80">({mineData.feed.length})</span>
          )}
        </button>

        <button
          type="button"
          onClick={() => switchTab('discover')}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium shrink-0 transition-colors ${
            tab === 'discover' ? 'bg-ink text-paper' : 'text-muted hover:text-ink hover:bg-elevated'
          }`}
        >
          <Search className="h-4 w-4" />
          <span>Discover</span>
        </button>

        <button
          type="button"
          onClick={() => switchTab('mine')}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium shrink-0 transition-colors ${
            tab === 'mine' ? 'bg-ink text-paper' : 'text-muted hover:text-ink hover:bg-elevated'
          }`}
        >
          <Users className="h-4 w-4" />
          <span>My Community</span>
          {pendingCount > 0 && (
            <span className="rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-white leading-none">
              {pendingCount}
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: CIRCLE FEED */}
      {tab === 'feed' && (
        <div>
          {!isAuthenticated ? (
            <div className="rounded-3xl border border-dashed border-line bg-surface p-12 text-center">
              <Lock className="h-8 w-8 text-accent mx-auto mb-3" />
              <h2 className="font-display text-2xl font-semibold text-ink">
                Sign in to view your community feed
              </h2>
              <p className="mt-2 text-sm text-muted max-w-md mx-auto">
                Join writers’ communities to read stories shared exclusively with approved members.
              </p>
              <Link
                to="/auth?next=/community"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                Sign in
              </Link>
            </div>
          ) : mineData.feed.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-line bg-surface p-12 text-center">
              <Sparkles className="h-8 w-8 text-accent mx-auto mb-3" />
              <h2 className="font-display text-2xl font-semibold text-ink">
                No community stories yet
              </h2>
              <p className="mt-2 text-sm text-muted max-w-md mx-auto">
                Request to join writers’ communities in Discover, or publish a story set to
                <span className="font-semibold text-ink"> Community only</span>.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => switchTab('discover')}
                  className="rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-semibold text-ink hover:border-accent"
                >
                  Discover communities
                </button>
                <button
                  type="button"
                  onClick={() => switchTab('mine')}
                  className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
                >
                  {mineData.myCommunity ? 'Manage my community' : 'Start my community'}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {mineData.feed.map((story) => (
                <StoryCard key={story.id} story={story} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DISCOVER COMMUNITIES */}
      {tab === 'discover' && (
        <div className="space-y-6">
          <form onSubmit={handleSearch} className="flex gap-2 max-w-lg">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search communities or @username…"
                className="w-full rounded-full border border-line bg-surface pl-10 pr-4 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper hover:bg-accent hover:text-white transition-colors"
            >
              Search
            </button>
          </form>

          {allCommunities.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-line bg-surface p-12 text-center">
              <Users className="h-8 w-8 text-muted mx-auto mb-3" />
              <h2 className="font-display text-2xl font-semibold text-ink">
                No communities found
              </h2>
              <p className="mt-2 text-sm text-muted">
                Be the first to start a private writing circle on SoulScript.
              </p>
              <button
                type="button"
                onClick={() => switchTab('mine')}
                className="mt-5 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                Start a community
              </button>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {allCommunities.map((cm) => (
                <div
                  key={cm.id}
                  className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-5 shadow-card"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <Link
                        to={`/profile/${cm.owner?.username}`}
                        className="flex items-center gap-2.5 min-w-0 group"
                      >
                        <Avatar user={cm.owner} size="sm" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-ink truncate group-hover:text-accent">
                            {cm.owner?.displayName}
                          </p>
                          <p className="text-[11px] text-muted truncate">@{cm.owner?.username}</p>
                        </div>
                      </Link>
                      <span className="inline-flex items-center gap-1 rounded-full bg-elevated px-2.5 py-0.5 text-[11px] font-medium text-muted shrink-0">
                        <Users className="h-3 w-3" />
                        {cm.membersCount}
                      </span>
                    </div>

                    <h3 className="mt-4 font-display text-xl font-semibold text-ink line-clamp-1">
                      {cm.name}
                    </h3>
                    <p className="mt-1.5 text-sm text-muted line-clamp-2 leading-relaxed">
                      {cm.description || 'A private circle for shared stories and reflections.'}
                    </p>
                  </div>

                  <div className="mt-5 pt-3 border-t border-line/70 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-muted">
                      {cm.communityStoriesCount} private {cm.communityStoriesCount === 1 ? 'story' : 'stories'}
                    </span>

                    {cm.membershipStatus === 'owner' ? (
                      <button
                        type="button"
                        onClick={() => switchTab('mine')}
                        className="rounded-full border border-line bg-elevated px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-accent"
                      >
                        Manage
                      </button>
                    ) : cm.membershipStatus === 'approved' ? (
                      <button
                        type="button"
                        disabled={busyId === cm.id}
                        onClick={() => handleLeave(cm)}
                        className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-3.5 py-1.5 text-xs font-semibold text-accent hover:bg-rose-50 hover:text-rose-600 transition-colors"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Member
                      </button>
                    ) : cm.membershipStatus === 'pending' ? (
                      <button
                        type="button"
                        disabled={busyId === cm.id}
                        onClick={() => handleLeave(cm)}
                        className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        Requested
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === cm.id}
                        onClick={() => handleRequestJoin(cm)}
                        className="inline-flex items-center gap-1 rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover transition-colors"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Join
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MY COMMUNITY */}
      {tab === 'mine' && (
        <div className="space-y-8">
          {!isAuthenticated ? (
            <div className="rounded-3xl border border-dashed border-line bg-surface p-12 text-center">
              <Users className="h-8 w-8 text-accent mx-auto mb-3" />
              <h2 className="font-display text-2xl font-semibold text-ink">
                Sign in to start your community
              </h2>
              <Link
                to="/auth?next=/community?tab=mine"
                className="mt-6 inline-flex rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                Sign in
              </Link>
            </div>
          ) : !mineData.myCommunity || editing ? (
            <form
              onSubmit={handleCreateOrUpdate}
              className="max-w-xl rounded-3xl border border-line bg-surface p-6 sm:p-8 shadow-card space-y-5"
            >
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  {mineData.myCommunity ? 'Edit Your Community' : 'Start Your Community'}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Readers can request to join from your profile bio. Once you approve them, they
                  can read stories you mark as <span className="font-semibold text-ink">Community only</span>.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                  Community Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Late Night Letters"
                  className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                  Description ({description.length}/300)
                </label>
                <textarea
                  rows={3}
                  maxLength={300}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What kind of private stories or drafts will you share here?"
                  className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink focus:border-accent focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
                >
                  {saving
                    ? 'Saving…'
                    : mineData.myCommunity
                    ? 'Save changes'
                    : 'Create community'}
                </button>
                {editing && (
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="rounded-full px-4 py-2.5 text-sm font-medium text-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          ) : (
            <>
              {/* Community Summary Card */}
              <div className="rounded-3xl border border-line bg-surface p-6 sm:p-8 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent mb-1">
                    <Lock className="h-3.5 w-3.5" />
                    Your Community
                  </div>
                  <h2 className="font-display text-3xl font-semibold text-ink">
                    {mineData.myCommunity.name}
                  </h2>
                  <p className="mt-1.5 text-sm text-muted max-w-xl">
                    {mineData.myCommunity.description || 'Share private stories with approved members.'}
                  </p>
                  <p className="mt-3 text-xs text-muted">
                    <span className="font-semibold text-ink">{mineData.members.length}</span> approved members ·{' '}
                    <span className="font-semibold text-ink">{mineData.pendingRequests.length}</span> pending requests
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-4 py-2 text-xs font-semibold text-ink hover:border-accent"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <Link
                    to="/write?visibility=community"
                    className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
                  >
                    <PenLine className="h-3.5 w-3.5" />
                    Post to community
                  </Link>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleDeleteCommunity}
                    title="Delete community"
                    aria-label="Delete community"
                    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 disabled:opacity-50 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>

              {/* Pending Requests */}
              <section className="space-y-4">
                <h3 className="font-display text-2xl font-semibold text-ink">
                  Join Requests ({mineData.pendingRequests.length})
                </h3>
                {mineData.pendingRequests.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-line bg-surface p-6 text-sm text-muted">
                    No pending requests right now. Share your profile so readers can request to join.
                  </p>
                ) : (
                  <div className="divide-y divide-line rounded-2xl border border-line bg-surface overflow-hidden">
                    {mineData.pendingRequests.map((req) => (
                      <div key={req.id} className="flex items-center justify-between gap-4 p-4">
                        <Link
                          to={`/profile/${req.username}`}
                          className="flex items-center gap-3 min-w-0 group"
                        >
                          <Avatar user={req} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink truncate group-hover:text-accent">
                              {req.displayName}
                            </p>
                            <p className="text-xs text-muted truncate">
                              @{req.username} · {timeAgo(req.requestedAt)}
                            </p>
                          </div>
                        </Link>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleRespond(req.id, 'approve')}
                            className="inline-flex items-center gap-1 rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleRespond(req.id, 'reject')}
                            className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-muted hover:text-rose-600 hover:border-rose-300"
                          >
                            <X className="h-3.5 w-3.5" />
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Approved Members */}
              <section className="space-y-4">
                <h3 className="font-display text-2xl font-semibold text-ink">
                  Members ({mineData.members.length})
                </h3>
                {mineData.members.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-line bg-surface p-6 text-sm text-muted">
                    Approved members will appear here and gain access to your community-only stories.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {mineData.members.map((member) => (
                      <div
                        key={member.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4"
                      >
                        <Link
                          to={`/profile/${member.username}`}
                          className="flex items-center gap-3 min-w-0 group"
                        >
                          <Avatar user={member} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink truncate group-hover:text-accent">
                              {member.displayName}
                            </p>
                            <p className="text-xs text-muted truncate">@{member.username}</p>
                          </div>
                        </Link>
                        <button
                          type="button"
                          disabled={busyId === member.id}
                          onClick={() => handleRespond(member.id, 'reject')}
                          title="Remove member"
                          className="rounded-full p-2 text-muted hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30 transition-colors"
                        >
                          <UserMinus className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      )}
    </div>
  );
}
