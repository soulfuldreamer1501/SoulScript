import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, LogIn, UserPlus } from 'lucide-react';

/**
 * Overlay lock card shown to signed-out readers after the story teaser preview.
 * Works cleanly on both the default reading page and inside dark/light templates.
 */
export default function StoryReadLock({
  teaserText = '',
  isDarkSurface = false,
  className = '',
}) {
  return (
    <div className={`relative mt-6 ${className}`}>
      {/* Soft blurred continuation peek */}
      {teaserText && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none overflow-hidden max-h-36 sm:max-h-40 opacity-45 blur-[5px] leading-relaxed whitespace-pre-line"
        >
          {teaserText}
        </div>
      )}

      {/* Smooth fade mask */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b ${
          isDarkSurface
            ? 'from-transparent via-[#0f1629]/70 to-[#0f1629]/95'
            : 'from-transparent via-paper/75 to-paper'
        }`}
      />

      {/* Lock Call-to-Action Card */}
      <div
        className={`relative z-10 ${
          teaserText ? '-mt-24 sm:-mt-28' : ''
        } mx-auto max-w-lg rounded-3xl border px-6 py-8 sm:px-8 sm:py-9 text-center shadow-lift backdrop-blur-md ${
          isDarkSurface
            ? 'border-white/20 bg-[#111827]/90 text-[#f5f0e6]'
            : 'border-line bg-surface/95 text-ink'
        }`}
      >
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-white shadow-md">
          <Lock className="h-5 w-5" />
        </div>

        <h3 className="font-display text-2xl sm:text-3xl font-semibold leading-tight">
          To read more, sign in
        </h3>

        <p
          className={`mt-2.5 text-sm leading-relaxed font-sans ${
            isDarkSurface ? 'text-white/75' : 'text-muted'
          }`}
        >
          You’ve read a short preview of this story. Sign in or create a free account on SoulScript
          to unlock the rest of the story.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3 font-sans">
          <Link
            to="/auth"
            className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold transition-colors ${
              isDarkSurface
                ? 'border-white/30 bg-white/10 text-white hover:bg-white/20'
                : 'border-line bg-paper text-ink hover:border-accent hover:text-accent'
            }`}
          >
            <LogIn className="h-4 w-4" />
            Sign in
          </Link>

          <Link
            to="/auth?mode=signup"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover transition-colors shadow-sm"
          >
            <UserPlus className="h-4 w-4" />
            Create your account
          </Link>
        </div>
      </div>
    </div>
  );
}
