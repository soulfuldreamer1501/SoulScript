import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Mail, LogOut, Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

/**
 * Global mandatory email-verification gate for unverified legacy manual users.
 * Appears immediately upon entering any page in the web app or Android APK
 * (except /verify-email). No skip or close button.
 */
export default function MandatoryVerifyModal() {
  const { user, isAuthenticated, logout, refreshUser } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [sending, setSending] = useState(false);

  if (!isAuthenticated || !user?.needsEmailVerification) return null;
  if (location.pathname === '/verify-email') return null;

  const handleVerifyNow = async () => {
    setSending(true);
    try {
      const res = await api.requestLegacyVerification();
      if (res?.alreadyVerified) {
        showToast(res.message || 'Your email is already verified!', 'success');
        await refreshUser();
        navigate('/dashboard', { replace: true });
        return;
      }
      if (res?.pollSecret) {
        localStorage.setItem('soulscript_verify_poll', res.pollSecret);
        localStorage.setItem('soulscript_verify_email', res?.email || user?.email || '');
      }
      showToast(res?.message || 'Verification email sent!', 'success');
      navigate(`/verify-email?email=${encodeURIComponent(res?.email || user?.email || '')}`);
    } catch (err) {
      showToast(err.message || 'Could not send verification email.', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/auth', { replace: true });
  };

  return (
    <div
      className="fixed inset-0 z-[180] flex items-center justify-center bg-black/65 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mandatory-verify-title"
    >
      <div className="animate-fade-up w-full max-w-md rounded-3xl border border-line bg-surface p-8 shadow-lift text-center space-y-5">
        <img
          src="/soulscript-logo.png"
          alt="SoulScript"
          className="mx-auto h-14 w-14 rounded-2xl shadow-sm"
        />
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
          <Mail className="h-6 w-6" />
        </div>

        <div>
          <h2 id="mandatory-verify-title" className="font-display text-3xl font-semibold text-ink">
            Verify your email
          </h2>
          <p className="mt-2.5 text-sm text-muted leading-relaxed">
            To keep <span className="font-semibold text-ink">SoulScript</span> safe, please verify{' '}
            <span className="font-semibold text-ink">{user.email}</span> before continuing to use
            your account.
          </p>
        </div>

        <button
          type="button"
          disabled={sending}
          onClick={handleVerifyNow}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60 transition-colors shadow-sm"
        >
          {sending && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{sending ? 'Sending link…' : 'Verify Now'}</span>
        </button>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-muted hover:text-ink transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );
}
