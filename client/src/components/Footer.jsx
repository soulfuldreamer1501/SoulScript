import React from 'react';
import { Link } from 'react-router-dom';
import { Feather, Download } from 'lucide-react';

const APK_DOWNLOAD_URL =
  import.meta.env.VITE_APK_URL || '/downloads/app-debug.apk';

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-surface/60">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white">
                <Feather className="h-4 w-4" />
              </div>
              <span className="font-display text-lg font-semibold text-ink">SoulScript</span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              A quiet, thoughtful corner of the internet for writers, poets, dreamers, and curious
              readers to share stories that stay with you.
            </p>
            <div>
              <a
                href={APK_DOWNLOAD_URL}
                download="app-debug.apk"
                className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-4 py-2 text-xs font-semibold text-ink hover:border-accent hover:text-accent transition-colors shadow-sm"
              >
                <Download className="h-3.5 w-3.5 text-accent" />
                <span>Download Android App (.apk)</span>
              </a>
            </div>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">
              Discover
            </h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/explore" className="text-ink/80 hover:text-accent">Explore Stories</Link></li>
              <li><Link to="/categories" className="text-ink/80 hover:text-accent">Browse Categories</Link></li>
              <li><Link to="/explore?sort=popular" className="text-ink/80 hover:text-accent">Trending Now</Link></li>
              <li><Link to="/explore?sort=liked" className="text-ink/80 hover:text-accent">Most Liked</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">
              Community
            </h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/write" className="text-ink/80 hover:text-accent">Write a Story</Link></li>
              <li><Link to="/bookmarks" className="text-ink/80 hover:text-accent">Saved Bookmarks</Link></li>
              <li><Link to="/auth?mode=signup" className="text-ink/80 hover:text-accent">Join SoulScript</Link></li>
              <li><Link to="/terms" className="text-ink/80 hover:text-accent">Terms &amp; Conditions</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-10 pt-6 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted">
          <p>© {new Date().getFullYear()} SoulScript. Crafted for storytellers everywhere.</p>
          <p>Read slowly. Write honestly.</p>
        </div>
      </div>
    </footer>
  );
}
