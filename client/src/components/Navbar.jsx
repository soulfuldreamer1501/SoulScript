import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import {
  Feather,
  Moon,
  Sun,
  Search,
  Bookmark,
  User,
  LogOut,
  Menu,
  X,
  PenLine,
  ChevronDown,
  LayoutDashboard,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import Avatar from './Avatar';
import NotificationBell from './NotificationBell';
import { api } from '../lib/api';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [suggestions, setSuggestions] = useState({ writers: [], stories: [] });
  const dropdownRef = useRef(null);
  const searchRef = useRef(null);
  const isNativeApp = Capacitor.isNativePlatform();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced live recommendations for usernames & stories
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 1) {
      setSuggestions({ writers: [], stories: [] });
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const [writersRes, storiesRes] = await Promise.all([
          api.writers(q),
          api.stories({ q, limit: 3 }),
        ]);
        setSuggestions({
          writers: (writersRes.writers || []).slice(0, 4),
          stories: (storiesRes.stories || []).slice(0, 3),
        });
      } catch {
        // Ignore transient search errors
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setMobileOpen(false);
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    setMobileOpen(false);
    await logout();
    showToast('You have been signed out.', 'info');
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-accent' : 'text-muted hover:text-ink'
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-line/80 bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1520px] items-center justify-between gap-3 xl:gap-5 px-4 sm:px-6">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-white shadow-sm transition-transform group-hover:-rotate-3">
            <Feather className="h-5 w-5" />
          </div>
          <span className="font-display text-xl font-semibold tracking-tight text-ink">
            SoulScript
          </span>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden lg:flex items-center gap-3.5 xl:gap-5 shrink-0 whitespace-nowrap">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/explore" className={navLinkClass}>
            Explore
          </NavLink>
          <NavLink to="/categories" className={navLinkClass}>
            Categories
          </NavLink>
          <NavLink to="/templates" className={navLinkClass}>
            Templates
          </NavLink>
          <NavLink to="/community" className={navLinkClass}>
            Community
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                Dashboard
              </NavLink>
              <NavLink to="/bookmarks" className={({ isActive }) => `hidden 2xl:inline ${navLinkClass({ isActive })}`}>
                Bookmarks
              </NavLink>
            </>
          )}
        </nav>

        {/* Search Input (Desktop) with live username & story suggestions */}
        <div ref={searchRef} className="hidden md:block flex-1 min-w-[260px] lg:min-w-[290px] max-w-md xl:max-w-lg relative">
          <form onSubmit={handleSearch} className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search stories, @username, tags..."
              className="w-full rounded-full border border-line bg-surface pl-10 pr-4 py-2 text-sm text-ink placeholder:text-muted/80 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all"
            />
          </form>

          {searchOpen && searchQuery.trim().length > 0 && (
            <div className="animate-fade-up absolute left-0 right-0 mt-2 rounded-2xl border border-line bg-surface shadow-lift overflow-hidden z-50">
              {suggestions.writers.length === 0 && suggestions.stories.length === 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    navigate(`/explore?q=${encodeURIComponent(searchQuery.trim())}`);
                  }}
                  className="w-full px-4 py-3 text-left text-xs text-muted hover:bg-elevated"
                >
                  Search all stories for “{searchQuery.trim()}”
                </button>
              ) : (
                <div className="divide-y divide-line/60">
                  {suggestions.writers.length > 0 && (
                    <div className="p-2">
                      <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                        Writers
                      </p>
                      {suggestions.writers.map((w) => (
                        <Link
                          key={w.id}
                          to={`/profile/${w.username}`}
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchQuery('');
                          }}
                          className="flex items-center gap-2.5 rounded-xl px-2 py-2 hover:bg-elevated transition-colors"
                        >
                          <Avatar user={w} size="sm" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-ink truncate">{w.displayName}</p>
                            <p className="text-[11px] text-accent truncate">@{w.username}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}

                  {suggestions.stories.length > 0 && (
                    <div className="p-2">
                      <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                        Stories
                      </p>
                      {suggestions.stories.map((s) => (
                        <Link
                          key={s.id}
                          to={`/story/${s.slug}`}
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchQuery('');
                          }}
                          className="block rounded-xl px-2.5 py-2 hover:bg-elevated transition-colors"
                        >
                          <p className="text-xs font-semibold text-ink truncate">{s.title}</p>
                          <p className="text-[11px] text-muted truncate">by @{s.author?.username}</p>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-muted hover:text-ink hover:border-muted/40 transition-colors"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {isAuthenticated && <NotificationBell />}

          {!isNativeApp && (
            <Link
              to="/write"
              className="hidden sm:inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors shadow-sm"
            >
              <PenLine className="h-4 w-4" />
              <span>Write</span>
            </Link>
          )}

          {isAuthenticated ? (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-2.5 hover:border-muted/40 transition-colors"
                aria-expanded={menuOpen}
              >
                <Avatar user={user} size="sm" />
                <span className="hidden 2xl:inline text-sm font-medium text-ink max-w-[110px] truncate">
                  {user.displayName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-muted" />
              </button>

              {menuOpen && (
                <div className="animate-fade-up absolute right-0 mt-2 w-60 rounded-2xl border border-line bg-surface p-2 shadow-lift">
                  <div className="px-3 py-2.5 border-b border-line mb-1.5">
                    <p className="text-sm font-semibold text-ink truncate">{user.displayName}</p>
                    <p className="text-xs text-muted truncate">@{user.username}</p>
                  </div>
                  <Link
                    to="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-ink hover:bg-elevated transition-colors"
                  >
                    <LayoutDashboard className="h-4 w-4 text-muted" />
                    Dashboard
                  </Link>
                  <Link
                    to={`/profile/${user.username}`}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-ink hover:bg-elevated transition-colors"
                  >
                    <User className="h-4 w-4 text-muted" />
                    My Profile
                  </Link>
                  <Link
                    to="/write"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-ink hover:bg-elevated transition-colors"
                  >
                    <PenLine className="h-4 w-4 text-muted" />
                    Write a Story
                  </Link>
                  <Link
                    to="/bookmarks"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-ink hover:bg-elevated transition-colors"
                  >
                    <Bookmark className="h-4 w-4 text-muted" />
                    Bookmarks
                  </Link>
                  <div className="my-1.5 border-t border-line" />
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-rose-600 dark:text-rose-400 hover:bg-elevated transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/auth"
                className="rounded-full px-3.5 py-2 text-sm font-medium text-ink hover:bg-elevated transition-colors"
              >
                Log in
              </Link>
              <Link
                to="/auth?mode=signup"
                className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:border-accent hover:text-accent transition-colors"
              >
                Sign up
              </Link>
            </div>
          )}

          {/* Mobile Menu Toggle (web only — native app uses bottom tab bar) */}
          {!isNativeApp && (
            <button
              onClick={() => setMobileOpen((prev) => !prev)}
              className="flex lg:hidden h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-line bg-surface px-4 py-4 space-y-4 animate-fade-up">
          <form onSubmit={handleSearch} className="relative md:hidden">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search stories, writers, tags..."
              className="w-full rounded-full border border-line bg-paper pl-10 pr-4 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </form>
          <div className="flex flex-col gap-1">
            {[
              { to: '/', label: 'Home' },
              { to: '/explore', label: 'Explore' },
              { to: '/categories', label: 'Categories' },
              { to: '/templates', label: 'Templates' },
              { to: '/community', label: 'Community' },
              { to: '/write', label: 'Write a Story' },
              ...(isAuthenticated
                ? [
                    { to: '/dashboard', label: 'Dashboard' },
                    { to: '/bookmarks', label: 'Bookmarks' },
                    { to: `/profile/${user.username}`, label: 'My Profile' },
                  ]
                : []),
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink hover:bg-elevated"
              >
                {item.label}
              </Link>
            ))}
          </div>
          {!isAuthenticated ? (
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-line">
              <Link
                to="/auth"
                onClick={() => setMobileOpen(false)}
                className="rounded-full border border-line py-2.5 text-center text-sm font-medium text-ink"
              >
                Log in
              </Link>
              <Link
                to="/auth?mode=signup"
                onClick={() => setMobileOpen(false)}
                className="rounded-full bg-accent py-2.5 text-center text-sm font-medium text-white"
              >
                Sign up
              </Link>
            </div>
          ) : (
            <button
              onClick={handleLogout}
              className="w-full rounded-xl border border-line py-2.5 text-sm font-medium text-rose-600 dark:text-rose-400"
            >
              Sign out
            </button>
          )}
        </div>
      )}
    </header>
  );
}
