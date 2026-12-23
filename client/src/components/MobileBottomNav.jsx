import React from 'react';
import { NavLink } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { Home, Compass, PenLine, Bookmark, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';

/**
 * Native-app-only bottom tab bar.
 * Renders strictly inside the Capacitor Android APK (Capacitor.isNativePlatform()),
 * leaving the website UI 100% unchanged.
 */
export default function MobileBottomNav() {
  const { user, isAuthenticated } = useAuth();

  if (!Capacitor.isNativePlatform()) return null;

  const tabClass = ({ isActive }) =>
    `flex flex-col items-center justify-center gap-0.5 flex-1 py-2 text-[10px] font-semibold transition-colors ${
      isActive ? 'text-accent' : 'text-muted hover:text-ink'
    }`;

  return (
    <nav
      aria-label="App navigation"
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-line/90 bg-surface/95 backdrop-blur-lg shadow-[0_-4px_24px_rgba(26,24,23,0.06)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto flex h-16 max-w-lg items-center justify-around px-2">
        <NavLink to="/" end className={tabClass}>
          <Home className="h-5 w-5" />
          <span>Home</span>
        </NavLink>

        <NavLink to="/explore" className={tabClass}>
          <Compass className="h-5 w-5" />
          <span>Explore</span>
        </NavLink>

        <NavLink
          to="/write"
          className="flex flex-col items-center justify-center -mt-5 shrink-0"
          aria-label="Write a Story"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-white shadow-lg ring-4 ring-paper transition-transform active:scale-95">
            <PenLine className="h-5 w-5" />
          </div>
          <span className="mt-0.5 text-[10px] font-semibold text-accent">Write</span>
        </NavLink>

        <NavLink to="/bookmarks" className={tabClass}>
          <Bookmark className="h-5 w-5" />
          <span>Saved</span>
        </NavLink>

        <NavLink to={isAuthenticated ? '/dashboard' : '/auth'} className={tabClass}>
          {isAuthenticated ? (
            <Avatar user={user} size="xs" className="ring-1 ring-accent/40" />
          ) : (
            <User className="h-5 w-5" />
          )}
          <span>{isAuthenticated ? 'Profile' : 'Sign in'}</span>
        </NavLink>
      </div>
    </nav>
  );
}
