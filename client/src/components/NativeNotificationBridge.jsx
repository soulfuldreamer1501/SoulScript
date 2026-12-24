import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { LocalNotifications } from '@capacitor/local-notifications';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const CHANNEL_ID = 'soulscript_activity';
const POLL_INTERVAL_MS = 60000;
const pushedKey = (userId) => `soulscript_pushed_notifs_${userId}`;

function readPushedIds(userId) {
  try {
    const raw = localStorage.getItem(pushedKey(userId));
    return raw ? new Set(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function savePushedIds(userId, idSet) {
  try {
    // Cap stored IDs to last 200 to keep localStorage lightweight
    const list = [...idSet].slice(-200);
    localStorage.setItem(pushedKey(userId), JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

function numericIdFromString(str = '') {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 2000000000 || 1;
}

/**
 * Fires native Android system notifications for every new follow, like,
 * comment, and reply when running inside the SoulScript Capacitor APK.
 */
export default function NativeNotificationBridge() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const checkingRef = useRef(false);

  useEffect(() => {
    if (!Capacitor.isNativePlatform() || !isAuthenticated || !user?.id) return;

    let cancelled = false;
    let intervalId = null;
    let actionListener = null;
    let stateListener = null;

    async function setup() {
      try {
        const permStatus = await LocalNotifications.checkPermissions();
        let display = permStatus.display;
        if (display !== 'granted') {
          const requested = await LocalNotifications.requestPermissions();
          display = requested.display;
        }
        if (display !== 'granted' || cancelled) return;

        await LocalNotifications.createChannel({
          id: CHANNEL_ID,
          name: 'SoulScript Activity',
          description: 'Likes, comments, replies, and new followers on SoulScript',
          importance: 4, // HIGH — pops banner & sound
          vibration: true,
        }).catch(() => {});

        actionListener = await LocalNotifications.addListener(
          'localNotificationActionPerformed',
          (event) => {
            const link = event?.notification?.extra?.link;
            if (typeof link === 'string' && link.startsWith('/')) {
              navigate(link);
            }
          }
        );

        const checkAndNotify = async () => {
          if (cancelled || checkingRef.current) return;
          checkingRef.current = true;
          try {
            const res = await api.myNotifications();
            const items = res?.notifications || [];
            if (cancelled || items.length === 0) return;

            const known = readPushedIds(user.id);
            // First run on this device: mark existing notifications as seen silently
            if (known === null) {
              savePushedIds(user.id, new Set(items.map((n) => n.id)));
              return;
            }

            const fresh = items.filter((n) => !known.has(n.id)).reverse();
            if (fresh.length === 0) return;

            const toSchedule = fresh.slice(-10).map((item, idx) => {
              const title =
                item.type === 'like'
                  ? 'New Like'
                  : item.type === 'comment'
                  ? 'New Comment'
                  : item.type === 'reply'
                  ? 'New Reply'
                  : 'New Follower';

              const body = item.storyTitle
                ? `${item.actor?.displayName || 'Someone'} ${item.message} “${item.storyTitle}”${
                    item.snippet ? `: ${item.snippet}` : ''
                  }`
                : `${item.actor?.displayName || 'Someone'} ${item.message}`;

              known.add(item.id);
              return {
                id: numericIdFromString(`${item.id}-${idx}`),
                channelId: CHANNEL_ID,
                title,
                body,
                extra: { link: item.link || '/dashboard' },
                schedule: { at: new Date(Date.now() + 250 + idx * 150) },
                smallIcon: 'ic_launcher',
              };
            });

            // Mark any remaining fresh IDs so they never re-fire
            for (const item of fresh) known.add(item.id);
            savePushedIds(user.id, known);

            if (toSchedule.length > 0) {
              await LocalNotifications.schedule({ notifications: toSchedule });
            }
          } catch {
            // Silently retry on next poll
          } finally {
            checkingRef.current = false;
          }
        };

        await checkAndNotify();
        intervalId = window.setInterval(checkAndNotify, POLL_INTERVAL_MS);

        stateListener = await CapApp.addListener('appStateChange', ({ isActive }) => {
          if (isActive) checkAndNotify();
        });
      } catch (err) {
        console.warn('[NativeNotificationBridge] setup skipped:', err?.message || err);
      }
    }

    setup();

    return () => {
      cancelled = true;
      if (intervalId) window.clearInterval(intervalId);
      actionListener?.remove?.();
      stateListener?.remove?.();
    };
  }, [isAuthenticated, user?.id, navigate]);

  return null;
}
