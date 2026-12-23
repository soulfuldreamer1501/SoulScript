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

  const renderTab = (to, label, IconComponent, end = false, isProfile = false) => (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `relative flex flex-col items-center justify-center gap-0.5 flex-1 py-2 text-[10px] font-semibold transition-all active:scale-95 ${
          isActive ? 'text-accent' : 'text-muted'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isProfile && isAuthenticated ? (
            <Avatar
              user={user}
              size="xs"
              className={isActive ? 'ring-2 ring-accent' : 'ring-1 ring-line'}
            />
          ) : (
            <IconComponent className={`h-5 w-5 ${isActive ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
          )}
          <span>{label}</span>
          {isActive && (
            <span className="absolute bottom-1 h-1 w-1 rounded-full bg-accent" />
          )}
        </>
      )}
    </NavLink>
  );

  return (
    <nav
      aria-label="App navigation"
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-line/90 bg-surface/95 backdrop-blur-xl shadow-[0_-6px_28px_rgba(26,24,23,0.08)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto flex h-16 max-w-lg items-center justify-around px-2">
        {renderTab('/', 'Home', Home, true)}
        {renderTab('/explore', 'Explore', Compass)}

        <NavLink
          to="/write"
          className="flex flex-col items-center justify-center -mt-5 shrink-0 transition-transform active:scale-90"
          aria-label="Write a Story"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-white shadow-lg ring-4 ring-paper">
            <PenLine className="h-5 w-5" />
          </div>
          <span className="mt-0.5 text-[10px] font-semibold text-accent">Write</span>
        </NavLink>

        {renderTab('/bookmarks', 'Saved', Bookmark)}
        {renderTab(
          isAuthenticated ? '/dashboard' : '/auth',
          isAuthenticated ? 'Profile' : 'Sign in',
          User,
          false,
          true
        )}
      </div>
    </nav>
  );
}
