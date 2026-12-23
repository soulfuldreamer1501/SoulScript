import React from 'react';

export function StoryCardSkeleton() {
  return (
    <div className="rounded-2xl border border-line bg-surface overflow-hidden animate-pulse">
      <div className="h-36 bg-elevated" />
      <div className="p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-full bg-elevated" />
          <div className="space-y-1.5 flex-1">
            <div className="h-3 w-28 rounded bg-elevated" />
            <div className="h-2.5 w-20 rounded bg-elevated" />
          </div>
        </div>
        <div className="h-5 w-4/5 rounded bg-elevated" />
        <div className="space-y-2">
          <div className="h-3.5 w-full rounded bg-elevated" />
          <div className="h-3.5 w-2/3 rounded bg-elevated" />
        </div>
        <div className="pt-3 border-t border-line flex justify-between">
          <div className="h-3.5 w-20 rounded bg-elevated" />
          <div className="h-3.5 w-6 rounded bg-elevated" />
        </div>
      </div>
    </div>
  );
}

export function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 rounded-full border-2 border-line border-t-accent animate-spin" />
        <p className="text-sm text-muted">Loading stories…</p>
      </div>
    </div>
  );
}
