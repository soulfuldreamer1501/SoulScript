import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, Users } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Avatar from './Avatar';

export default function FollowListModal({ isOpen, onClose, username, mode = 'followers', onCountsChanged }) {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isOpen || !username) return;
    let active = true;
    setLoading(true);
    const fetcher = mode === 'following' ? api.following(username) : api.followers(username);
    fetcher
      .then((res) => {
        if (active) setList(res.users || []);
      })
      .catch((err) => {
        if (active) showToast(err.message, 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, username, mode, showToast]);

  if (!isOpen) return null;

  const handleToggleFollow = async (target) => {
    if (!isAuthenticated) {
      showToast('Sign in to follow writers.', 'info');
      onClose();
      navigate('/auth');
      return;
    }
    try {
      const res = await api.toggleFollow(target.username);
      setList((prev) =>
        prev.map((w) =>
          w.id === target.id
            ? { ...w, isFollowing: res.following, followersCount: res.followersCount }
            : w
        )
      );
      onCountsChanged?.();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const title = mode === 'following' ? 'Following' : 'Followers';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="animate-fade-up w-full max-w-md rounded-3xl border border-line bg-surface shadow-lift overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-accent" />
            <h3 className="font-display text-2xl font-semibold text-ink">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-muted hover:bg-elevated hover:text-ink transition-colors"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-2.5">
          {loading ? (
            <p className="py-10 text-center text-sm text-muted">Loading {title.toLowerCase()}…</p>
          ) : list.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-ink">
                {mode === 'following' ? 'Not following anyone yet' : 'No followers yet'}
              </p>
              <p className="text-xs text-muted mt-1">
                {mode === 'following'
                  ? 'Explore stories to discover writers worth following.'
                  : 'Publish stories and connect with readers to grow your audience.'}
              </p>
            </div>
          ) : (
            list.map((writer) => {
              const isMe = user?.id === writer.id;
              return (
                <div
                  key={writer.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-paper p-3"
                >
                  <Link
                    to={`/profile/${writer.username}`}
                    onClick={onClose}
                    className="flex items-center gap-3 min-w-0 group flex-1"
                  >
                    <Avatar user={writer} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink truncate group-hover:text-accent">
                        {writer.displayName}
                      </p>
                      <p className="text-xs text-muted truncate">@{writer.username}</p>
                    </div>
                  </Link>

                  {!isMe && (
                    <button
                      type="button"
                      onClick={() => handleToggleFollow(writer)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        writer.isFollowing
                          ? 'border border-line bg-elevated text-ink'
                          : 'bg-ink text-paper hover:bg-accent hover:text-white'
                      }`}
                    >
                      {writer.isFollowing ? 'Following' : 'Follow'}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
