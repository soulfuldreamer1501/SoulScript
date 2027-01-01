import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Heart, MessageCircle, UserPlus, CheckCheck, CornerDownRight, Mail, PenLine, Sparkles, Users } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';
import { timeAgo } from '../lib/utils';
import { getDailyPrompt } from '../lib/writingPrompts';

const seenKey = (userId) => `soulscript_notif_seen_${userId}`;

export default function NotificationBell() {
  const { user, isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [lastSeen, setLastSeen] = useState(0);
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (!user?.id) return;
    const saved = Number(localStorage.getItem(seenKey(user.id)) || 0);
    setLastSeen(saved);
  }, [user?.id]);

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const res = await api.myNotifications();
      setItems(res.notifications || []);
    } catch {
      // Quietly ignore transient network blips
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchNotifications();
    const interval = window.setInterval(fetchNotifications, 45000);
    return () => window.clearInterval(interval);
  }, [isAuthenticated, fetchNotifications]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  if (!isAuthenticated) return null;

  const unreadCount = items.filter((n) => new Date(n.createdAt).getTime() > lastSeen).length;

  const markAllRead = () => {
    if (!user?.id) return;
    const now = Date.now();
    localStorage.setItem(seenKey(user.id), String(now));
    setLastSeen(now);
  };

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      fetchNotifications();
    }
  };

  const renderIcon = (type) => {
    if (type === 'like') return <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />;
    if (type === 'reply') return <CornerDownRight className="h-3.5 w-3.5 text-accent" />;
    if (type === 'comment') return <MessageCircle className="h-3.5 w-3.5 text-accent" />;
    if (type === 'story') return <PenLine className="h-3.5 w-3.5 text-accent" />;
    if (type === 'community_request' || type === 'community_approved') {
      return <Users className="h-3.5 w-3.5 text-accent" />;
    }
    if (type === 'verify') return <Mail className="h-3.5 w-3.5 text-accent" />;
    return <UserPlus className="h-3.5 w-3.5 text-forest" />;
  };

  const dailyPrompt = getDailyPrompt();

  return (
    <div className="relative" ref={wrapperRef}>
      <button
        type="button"
        onClick={handleToggle}
        className="relative flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-muted hover:text-ink hover:border-muted/40 transition-colors"
        aria-label="Notifications"
        title="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white shadow-sm">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="animate-fade-up fixed left-3 right-3 top-[72px] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-[360px] rounded-2xl border border-line bg-surface shadow-lift overflow-hidden z-[110]">
          <div className="flex items-center justify-between px-4 py-3 border-b border-line">
            <h3 className="font-display text-lg font-semibold text-ink">Notifications</h3>
            {items.length > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[70vh] sm:max-h-[400px] overflow-y-auto divide-y divide-line/60">
            <Link
              to="/write"
              onClick={() => setOpen(false)}
              className="flex items-start gap-3 px-4 py-3 bg-accent-soft/45 hover:bg-accent-soft/75 transition-colors"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-white shadow-sm mt-0.5">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                  Daily Spark · {dailyPrompt.title}
                </p>
                <p className="mt-0.5 text-xs text-ink leading-snug">
                  {dailyPrompt.body}
                </p>
              </div>
            </Link>

            {loading && items.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted">Loading…</div>
            ) : items.length === 0 ? (
              <div className="py-10 px-6 text-center">
                <Bell className="h-7 w-7 text-muted/60 mx-auto mb-2" />
                <p className="text-sm font-medium text-ink">You’re all caught up</p>
                <p className="text-xs text-muted mt-1">
                  Likes, comments, replies, and new followers on your stories will appear here.
                </p>
              </div>
            ) : (
              items.map((item) => {
                const isUnread = new Date(item.createdAt).getTime() > lastSeen;
                return (
                  <Link
                    key={item.id}
                    to={item.link}
                    onClick={() => {
                      markAllRead();
                      setOpen(false);
                    }}
                    className={`flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-elevated/70 ${
                      isUnread ? 'bg-accent-soft/40' : ''
                    }`}
                  >
                    <div className="relative shrink-0">
                      <Avatar user={item.actor} size="sm" />
                      <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-surface border border-line shadow-sm">
                        {renderIcon(item.type)}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs leading-relaxed text-ink">
                        <span className="font-semibold">{item.actor?.displayName}</span>{' '}
                        <span className="text-muted">{item.message}</span>
                        {item.storyTitle ? (
                          <>
                            {' '}
                            <span className="font-medium text-ink">“{item.storyTitle}”</span>
                          </>
                        ) : null}
                      </p>
                      {item.snippet && (
                        <p className="mt-1 text-xs italic text-muted line-clamp-1">
                          “{item.snippet}”
                        </p>
                      )}
                      <p className="mt-1 text-[11px] text-muted/80">{timeAgo(item.createdAt)}</p>
                    </div>

                    {isUnread && (
                      <span className="mt-2 h-2 w-2 rounded-full bg-accent shrink-0" />
                    )}
                  </Link>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
