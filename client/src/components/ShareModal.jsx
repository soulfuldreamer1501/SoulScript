import React, { useState } from 'react';
import { X, Copy, Check, Share2, ExternalLink } from 'lucide-react';
import { useToast } from '../context/ToastContext';

export default function ShareModal({ isOpen, onClose, story }) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  if (!isOpen || !story) return null;

  const url = `${window.location.origin}/story/${story.slug}`;
  const text = `Read "${story.title}" by @${story.author?.username} on SoulScript`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      showToast('Story link copied to clipboard!', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Could not copy automatically. Please copy the link manually.', 'error');
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: story.title, text, url });
      } catch {
        // User cancelled
      }
    }
  };

  const xUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
  const waUrl = `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="animate-fade-up w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-lift"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="font-display text-2xl font-semibold text-ink">Share this story</h3>
            <p className="text-sm text-muted mt-1 line-clamp-1">{story.title}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-muted hover:bg-elevated hover:text-ink transition-colors"
            aria-label="Close share dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-line bg-paper p-2 mb-5">
          <input
            type="text"
            readOnly
            value={url}
            className="flex-1 bg-transparent px-2 text-sm text-ink focus:outline-none truncate"
          />
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover transition-colors shrink-0"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <a
            href={xUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl border border-line bg-paper py-2.5 text-sm font-medium text-ink hover:border-accent hover:text-accent transition-colors"
          >
            <span>Share on X</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl border border-line bg-paper py-2.5 text-sm font-medium text-ink hover:border-accent hover:text-accent transition-colors"
          >
            <span>WhatsApp</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {typeof navigator.share === 'function' && (
          <button
            onClick={handleNativeShare}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-elevated py-2.5 text-sm font-medium text-ink hover:bg-line/70 transition-colors"
          >
            <Share2 className="h-4 w-4" />
            More sharing options
          </button>
        )}
      </div>
    </div>
  );
}
