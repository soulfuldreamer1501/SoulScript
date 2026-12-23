import React from 'react';
import { Link } from 'react-router-dom';
import { Feather } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
        <Feather className="h-7 w-7" />
      </div>
      <h1 className="font-display text-4xl font-semibold text-ink">Page not found</h1>
      <p className="mt-3 text-sm text-muted leading-relaxed">
        This chapter doesn’t seem to exist yet—perhaps it’s still waiting to be written.
      </p>
      <div className="mt-7 flex items-center justify-center gap-3">
        <Link
          to="/"
          className="rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
        >
          Go home
        </Link>
        <Link
          to="/explore"
          className="rounded-full border border-line bg-surface px-6 py-2.5 text-sm font-medium text-ink hover:border-accent"
        >
          Explore stories
        </Link>
      </div>
    </div>
  );
}
