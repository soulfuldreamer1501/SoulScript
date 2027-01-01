import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Pencil,
  BookOpen,
  Heart,
  Bookmark,
  FileText,
  Lock,
  X,
  PenLine,
  Users,
  UserPlus,
  Clock,
  Check,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/Avatar';
import AvatarUploader from '../components/AvatarUploader';
import StoryCard from '../components/StoryCard';
import FollowListModal from '../components/FollowListModal';
import { PageLoader } from '../components/LoadingSkeleton';
import { formatDate } from '../lib/utils';

export default function ProfilePage() {
  const { username } = useParams();
  const { isAuthenticated, updateUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('published');
  const [editOpen, setEditOpen] = useState(false);
  const [followModal, setFollowModal] = useState(null); // null | 'followers' | 'following'

  // Edit form state
  const [displayName, setDisplayName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [likesPublic, setLikesPublic] = useState(false);
  const [bookmarksPublic, setBookmarksPublic] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.profile(username);
      setData(res);
      setDisplayName(res.profile.displayName);
      setEditUsername(res.profile.username);
      setBio(res.profile.bio || '');
      setAvatarUrl(res.profile.avatarUrl || '');
      setLikesPublic(Boolean(res.profile.likesPublic));
      setBookmarksPublic(Boolean(res.profile.bookmarksPublic));
    } catch (err) {
      showToast(err.message, 'error');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [username, showToast]);

  useEffect(() => {
    loadProfile();
    setTab('published');
  }, [loadProfile]);

  const handleFollow = async () => {
    if (!isAuthenticated) {
      showToast('Sign in to follow writers.', 'info');
      navigate('/auth');
      return;
    }
    try {
      const res = await api.toggleFollow(data.profile.username);
      setData((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          isFollowing: res.following,
          followersCount: res.followersCount,
        },
      }));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCommunityAction = async () => {
    const cm = data?.community;
    if (!cm) return;
    if (!isAuthenticated) {
      showToast('Sign in to join this community.', 'info');
      navigate('/auth');
      return;
    }
    if (cm.membershipStatus === 'owner') {
      navigate('/community?tab=mine');
      return;
    }
    try {
      if (cm.membershipStatus === 'pending' || cm.membershipStatus === 'approved') {
        await api.leaveCommunity(cm.id);
        showToast(
          cm.membershipStatus === 'pending'
            ? 'Join request cancelled.'
            : `Left ${cm.name}.`,
          'info'
        );
      } else {
        await api.requestJoinCommunity(cm.id);
        showToast(`Request sent to join ${cm.name}!`, 'success');
      }
      loadProfile();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updateProfile({
        displayName: displayName.trim(),
        username: editUsername.trim(),
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim(),
        likesPublic,
        bookmarksPublic,
      });
      updateUser(res.user);
      setEditOpen(false);
      showToast('Profile updated!', 'success');
      if (res.user.username !== username) {
        navigate(`/profile/${res.user.username}`, { replace: true });
      } else {
        loadProfile();
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader />;

  if (!data) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-semibold text-ink">Writer not found</h1>
        <p className="mt-2 text-muted">We couldn’t find an account with username @{username}.</p>
        <Link
          to="/"
          className="mt-6 inline-flex rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white"
        >
          Back home
        </Link>
      </div>
    );
  }

  const { profile, community, isOwner, publishedStories, drafts, canSeeLikes, likedStories, canSeeBookmarks, bookmarkedStories } = data;

  const publicStories = publishedStories.filter((s) => (s.visibility || 'public') === 'public');
  const communityOnlyStories = publishedStories.filter((s) => s.visibility === 'community');
  const canSeeCommunityTab =
    isOwner || community?.membershipStatus === 'approved' || communityOnlyStories.length > 0;

  const tabs = [
    { id: 'published', label: 'Published', count: publicStories.length, icon: BookOpen },
    ...(canSeeCommunityTab
      ? [{ id: 'community', label: 'Community', count: communityOnlyStories.length, icon: Users }]
      : []),
    ...(isOwner ? [{ id: 'drafts', label: 'Drafts', count: drafts.length, icon: FileText }] : []),
    { id: 'likes', label: 'Liked', count: canSeeLikes ? likedStories.length : null, icon: Heart, locked: !canSeeLikes },
    { id: 'bookmarks', label: 'Bookmarks', count: canSeeBookmarks ? bookmarkedStories.length : null, icon: Bookmark, locked: !canSeeBookmarks },
  ];

  const activeStories =
    tab === 'published'
      ? publicStories
      : tab === 'community'
      ? communityOnlyStories
      : tab === 'drafts'
      ? drafts
      : tab === 'likes'
      ? likedStories
      : bookmarkedStories;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Profile Header */}
      <div className="rounded-3xl border border-line bg-surface p-6 sm:p-10 shadow-card mb-10">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <Avatar user={profile} size="xl" />
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">
                {profile.displayName}
              </h1>
              <p className="text-sm font-medium text-accent mt-0.5">@{profile.username}</p>
              <p className="mt-3 max-w-xl text-sm sm:text-base text-muted leading-relaxed">
                {profile.bio || (isOwner ? 'Add a short bio to tell readers what you love writing about.' : 'Storyteller on SoulScript.')}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-5 text-sm">
                <div>
                  <span className="font-semibold text-ink">{profile.storiesCount}</span>{' '}
                  <span className="text-muted">stories</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFollowModal('followers')}
                  className="hover:text-accent transition-colors"
                >
                  <span className="font-semibold text-ink">{profile.followersCount}</span>{' '}
                  <span className="text-muted">followers</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFollowModal('following')}
                  className="hover:text-accent transition-colors"
                >
                  <span className="font-semibold text-ink">{profile.followingCount}</span>{' '}
                  <span className="text-muted">following</span>
                </button>
                <div className="text-xs text-muted">
                  Joined {formatDate(profile.createdAt)}
                </div>
              </div>

              {/* Community chip directly inside the bio area */}
              {community ? (
                <div className="mt-4 inline-flex flex-wrap items-center gap-2.5 rounded-2xl border border-line bg-paper px-3.5 py-2">
                  <div className="flex items-center gap-2 text-xs">
                    <Users className="h-3.5 w-3.5 text-accent shrink-0" />
                    <span className="font-semibold text-ink">{community.name}</span>
                    <span className="text-muted">· {community.membersCount} members</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCommunityAction}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                      community.membershipStatus === 'owner'
                        ? 'bg-elevated text-ink hover:bg-accent hover:text-white'
                        : community.membershipStatus === 'approved'
                        ? 'bg-accent-soft text-accent'
                        : community.membershipStatus === 'pending'
                        ? 'border border-amber-400/50 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300'
                        : 'bg-accent text-white hover:bg-accent-hover'
                    }`}
                  >
                    {community.membershipStatus === 'owner' ? (
                      'Manage'
                    ) : community.membershipStatus === 'approved' ? (
                      <>
                        <Check className="h-3 w-3" />
                        Member
                      </>
                    ) : community.membershipStatus === 'pending' ? (
                      <>
                        <Clock className="h-3 w-3" />
                        Requested
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-3 w-3" />
                        Join community
                      </>
                    )}
                  </button>
                </div>
              ) : isOwner ? (
                <div className="mt-4">
                  <Link
                    to="/community?tab=mine"
                    className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-accent/60 bg-accent-soft/40 px-3.5 py-1.5 text-xs font-semibold text-accent hover:bg-accent-soft transition-colors"
                  >
                    <Users className="h-3.5 w-3.5" />
                    Start your community
                  </Link>
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isOwner ? (
              <>
                <button
                  onClick={() => setEditOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-4 py-2 text-sm font-medium text-ink hover:border-accent hover:text-accent transition-colors"
                >
                  <Pencil className="h-4 w-4" />
                  Edit profile
                </button>
                <Link
                  to="/write"
                  className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover transition-colors"
                >
                  <PenLine className="h-4 w-4" />
                  Write
                </Link>
              </>
            ) : (
              <button
                onClick={handleFollow}
                className={`rounded-full px-6 py-2.5 text-sm font-semibold transition-colors ${
                  profile.isFollowing
                    ? 'border border-line bg-elevated text-ink hover:border-rose-400 hover:text-rose-600'
                    : 'bg-accent text-white hover:bg-accent-hover'
                }`}
              >
                {profile.isFollowing ? 'Following' : 'Follow'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-line pb-3 mb-8">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium shrink-0 transition-colors ${
                active ? 'bg-ink text-paper' : 'text-muted hover:text-ink hover:bg-elevated'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{t.label}</span>
              {t.locked ? (
                <Lock className="h-3.5 w-3.5 opacity-70" />
              ) : (
                <span className={`text-xs ${active ? 'opacity-80' : 'text-muted'}`}>
                  ({t.count})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {(tab === 'likes' && !canSeeLikes) || (tab === 'bookmarks' && !canSeeBookmarks) ? (
        <div className="rounded-3xl border border-dashed border-line bg-surface p-12 text-center">
          <Lock className="h-8 w-8 text-muted mx-auto mb-3" />
          <h3 className="font-display text-2xl font-semibold text-ink">
            This shelf is private
          </h3>
          <p className="mt-2 text-sm text-muted">
            @{profile.username} keeps their {tab === 'likes' ? 'liked stories' : 'bookmarks'} private.
          </p>
        </div>
      ) : activeStories.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line bg-surface p-12 text-center">
          <h3 className="font-display text-2xl font-semibold text-ink">
            {tab === 'drafts'
              ? 'No drafts saved'
              : tab === 'community'
              ? 'No community stories yet'
              : tab === 'published'
              ? 'No published stories yet'
              : tab === 'likes'
              ? 'No liked stories yet'
              : 'No bookmarks yet'}
          </h3>
          {isOwner && (tab === 'drafts' || tab === 'published' || tab === 'community') && (
            <Link
              to={tab === 'community' ? '/write?visibility=community' : '/write'}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              <PenLine className="h-4 w-4" />
              {tab === 'community' ? 'Share to community' : 'Write your first story'}
            </Link>
          )}
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {activeStories.map((story) =>
            tab === 'drafts' ? (
              <div
                key={story.id}
                className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-5 shadow-card"
              >
                <div>
                  <span className="rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 px-2.5 py-0.5 text-[11px] font-semibold">
                    Draft
                  </span>
                  <h3 className="mt-3 font-display text-xl font-semibold text-ink line-clamp-2">
                    {story.title}
                  </h3>
                  <p className="mt-2 text-sm text-muted line-clamp-3">{story.description}</p>
                </div>
                <div className="mt-5 pt-3 border-t border-line flex items-center justify-between text-xs text-muted">
                  <span>Updated {formatDate(story.updatedAt)}</span>
                  <Link
                    to={`/write?edit=${story.id}`}
                    className="font-semibold text-accent hover:underline"
                  >
                    Continue editing →
                  </Link>
                </div>
              </div>
            ) : (
              <StoryCard key={story.id} story={story} />
            )
          )}
        </div>
      )}

      {/* Edit Profile Modal */}
      {editOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4"
          onClick={() => setEditOpen(false)}
        >
          <form
            onSubmit={handleSaveProfile}
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-up w-full max-w-lg rounded-3xl border border-line bg-surface p-6 sm:p-7 shadow-lift space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-ink">Edit Profile</h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="rounded-full p-2 text-muted hover:bg-elevated hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-4 pb-2 border-b border-line">
              <AvatarUploader
                user={{ ...profile, avatarUrl }}
                size="lg"
                showLabel
                onUploaded={(url) => {
                  setAvatarUrl(url);
                  setData((prev) =>
                    prev ? { ...prev, profile: { ...prev.profile, avatarUrl: url } } : prev
                  );
                }}
              />
              <div>
                <p className="text-sm font-semibold text-ink">Profile Photo</p>
                <p className="text-xs text-muted mt-0.5">
                  Any size JPG, PNG, or WebP · Auto-compressed under 2 MB
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                Display Name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                Username
              </label>
              <input
                type="text"
                required
                value={editUsername}
                onChange={(e) => setEditUsername(e.target.value)}
                className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                Profile Picture URL (optional)
              </label>
              <input
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://example.com/photo.jpg"
                className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                Bio ({bio.length}/400)
              </label>
              <textarea
                rows={3}
                maxLength={400}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell readers a little about your voice and favorite genres..."
                className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink focus:border-accent focus:outline-none resize-none"
              />
            </div>

            <div className="space-y-2.5 pt-2 border-t border-line">
              <label className="flex items-center justify-between text-sm text-ink cursor-pointer">
                <span>Make liked stories public</span>
                <input
                  type="checkbox"
                  checked={likesPublic}
                  onChange={(e) => setLikesPublic(e.target.checked)}
                  className="h-4 w-4 accent-[#C25E3A]"
                />
              </label>
              <label className="flex items-center justify-between text-sm text-ink cursor-pointer">
                <span>Make bookmarked stories public</span>
                <input
                  type="checkbox"
                  checked={bookmarksPublic}
                  onChange={(e) => setBookmarksPublic(e.target.checked)}
                  className="h-4 w-4 accent-[#C25E3A]"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="rounded-full px-4 py-2 text-sm font-medium text-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-accent px-6 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      <FollowListModal
        isOpen={Boolean(followModal)}
        onClose={() => setFollowModal(null)}
        username={profile.username}
        mode={followModal || 'followers'}
        onCountsChanged={loadProfile}
      />
    </div>
  );
}
