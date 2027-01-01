import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { LocalNotifications } from '@capacitor/local-notifications';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { pickShuffledPrompts } from '../lib/writingPrompts';

const CHANNEL_ID = 'soulscript_activity';
const DAILY_CHANNEL_ID = 'soulscript_daily_inspiration';
const DAILY_BASE_ID = 9100000;
const DAILY_DAYS_AHEAD = 7;
// 2 daily slots: 10:00 AM and 8:00 PM local time
const DAILY_SLOTS = [
  { hour: 10, minute: 0 },
  { hour: 20, minute: 0 },
];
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
          description: 'Likes, comments, replies, new stories, and followers on SoulScript',
          importance: 4, // HIGH — pops banner & sound
          vibration: true,
        }).catch(() => {});

        await LocalNotifications.createChannel({
          id: DAILY_CHANNEL_ID,
          name: 'Daily Writing Inspiration',
          description: 'Two short daily prompts to inspire your next story',
          importance: 3, // DEFAULT — gentle chime & banner
          vibration: false,
        }).catch(() => {});

        // Schedule 2 random inspiring writing notifications per day for the next 7 days
        const scheduleDailyInspiration = async () => {
          try {
            const totalSlots = DAILY_DAYS_AHEAD * DAILY_SLOTS.length;
            const cancelIds = Array.from({ length: totalSlots }, (_, i) => ({
              id: DAILY_BASE_ID + i + 1,
            }));
            await LocalNotifications.cancel({ notifications: cancelIds }).catch(() => {});

            const prompts = pickShuffledPrompts(totalSlots);
            const now = Date.now();
            const notifications = [];
            let promptIdx = 0;

            for (let dayOffset = 0; dayOffset < DAILY_DAYS_AHEAD; dayOffset++) {
              for (const slot of DAILY_SLOTS) {
                const target = new Date();
                target.setDate(target.getDate() + dayOffset);
                target.setHours(slot.hour, slot.minute, 0, 0);
                // Skip slots that already passed today
                if (target.getTime() <= now + 60 * 1000) continue;

                const prompt = prompts[promptIdx++];
                notifications.push({
                  id: DAILY_BASE_ID + promptIdx,
                  channelId: DAILY_CHANNEL_ID,
                  title: prompt.title,
                  body: prompt.body,
                  extra: { link: '/write' },
                  schedule: { at: target },
                  smallIcon: 'ic_launcher',
                });
              }
            }

            if (notifications.length > 0) {
              await LocalNotifications.schedule({ notifications });
            }
          } catch {
            // Silently skip if scheduling fails
          }
        };

        await scheduleDailyInspiration();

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
                  : item.type === 'story'
                  ? 'New Story'
                  : item.type === 'community_request'
                  ? 'Community Request'
                  : item.type === 'community_approved'
                  ? 'Welcome to the Community'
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
