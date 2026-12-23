import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, CornerDownRight, Trash2, Send } from 'lucide-react';
import Avatar from './Avatar';
import { timeAgo } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';

function CommentItem({ comment, storyId, onChanged, depth = 0 }) {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyBody, setReplyBody] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isOwner = user?.id === comment.author?.id;

  const handleReply = async (e) => {
    e.preventDefault();
    if (!replyBody.trim()) return;
    setSubmitting(true);
    try {
      await api.postComment(storyId, { body: replyBody.trim(), parentId: comment.id });
      setReplyBody('');
      setReplyOpen(false);
      showToast('Reply posted.', 'success');
      onChanged();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this comment and its replies?')) return;
    try {
      await api.deleteComment(comment.id);
      showToast('Comment deleted.', 'info');
      onChanged();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className={depth > 0 ? 'ml-6 sm:ml-10 pl-4 border-l-2 border-line mt-4' : ''}>
      <div className="rounded-2xl border border-line bg-surface p-4">
        <div className="flex items-start justify-between gap-3">
          <Link
            to={`/profile/${comment.author?.username}`}
            className="flex items-center gap-2.5 group"
          >
            <Avatar user={comment.author} size="sm" />
            <div>
              <p className="text-sm font-semibold text-ink group-hover:text-accent transition-colors">
                {comment.author?.displayName}
              </p>
              <p className="text-xs text-muted">
                @{comment.author?.username} · {timeAgo(comment.createdAt)}
              </p>
            </div>
          </Link>
          {isOwner && (
            <button
              onClick={handleDelete}
              className="rounded-lg p-1.5 text-muted hover:text-rose-600 hover:bg-elevated transition-colors"
              title="Delete comment"
              aria-label="Delete comment"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <p className="mt-3 text-sm leading-relaxed text-ink/90 whitespace-pre-wrap">
          {comment.body}
        </p>

        {isAuthenticated && depth < 2 && (
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setReplyOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-accent transition-colors"
            >
              <CornerDownRight className="h-3.5 w-3.5" />
              {replyOpen ? 'Cancel reply' : 'Reply'}
            </button>
          </div>
        )}

        {replyOpen && (
          <form onSubmit={handleReply} className="mt-3 space-y-2">
            <textarea
              value={replyBody}
              onChange={(e) => setReplyBody(e.target.value)}
              rows={2}
              placeholder={`Reply to @${comment.author?.username}...`}
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 resize-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReplyOpen(false)}
                className="rounded-full px-3 py-1.5 text-xs font-medium text-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !replyBody.trim()}
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
              >
                <Send className="h-3 w-3" />
                {submitting ? 'Posting...' : 'Post Reply'}
              </button>
            </div>
          </form>
        )}
      </div>

      {comment.replies?.length > 0 && (
        <div className="space-y-3">
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              storyId={storyId}
              onChanged={onChanged}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function CommentSection({ storyId, comments, total, onRefresh }) {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!body.trim()) return;
    setSubmitting(true);
    try {
      await api.postComment(storyId, { body: body.trim() });
      setBody('');
      showToast('Comment published!', 'success');
      onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="comments" className="mt-14 pt-10 border-t border-line">
      <div className="flex items-center gap-2.5 mb-6">
        <MessageCircle className="h-5 w-5 text-accent" />
        <h2 className="font-display text-2xl font-semibold text-ink">
          Responses <span className="text-muted font-normal text-xl">({total})</span>
        </h2>
      </div>

      {isAuthenticated ? (
        <form onSubmit={handleSubmit} className="rounded-2xl border border-line bg-surface p-4 sm:p-5 mb-8 shadow-card">
          <div className="flex items-center gap-2.5 mb-3">
            <Avatar user={user} size="sm" />
            <span className="text-sm font-medium text-ink">
              Share your thoughts as <span className="text-accent">@{user.username}</span>
            </span>
          </div>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            maxLength={1500}
            placeholder="What lingered with you after reading this story?"
            className="w-full rounded-xl border border-line bg-paper px-4 py-3 text-sm text-ink placeholder:text-muted/80 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 resize-y"
          />
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-muted">{body.length}/1500</span>
            <button
              type="submit"
              disabled={submitting || !body.trim()}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50 transition-colors"
            >
              <Send className="h-3.5 w-3.5" />
              {submitting ? 'Publishing...' : 'Post Response'}
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-2xl border border-dashed border-line bg-surface/70 p-6 text-center mb-8">
          <p className="text-sm text-muted mb-3">
            Join the conversation. Sign in to leave a response or reply to fellow readers.
          </p>
          <Link
            to="/auth"
            className="inline-flex items-center rounded-full bg-accent px-5 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors"
          >
            Sign in to comment
          </Link>
        </div>
      )}

      {comments.length === 0 ? (
        <p className="text-center py-8 text-sm text-muted">
          No responses yet. Be the first reader to share a reflection.
        </p>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              storyId={storyId}
              onChanged={onRefresh}
            />
          ))}
        </div>
      )}
    </section>
  );
}
