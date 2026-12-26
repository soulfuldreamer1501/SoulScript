import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, CheckCircle2, RefreshCw, Loader2, ArrowLeft, ArrowRight } from 'lucide-react';
import { api, setToken } from '../lib/api';
import { isSupabaseAuthConfigured, supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const email = searchParams.get('email') || '';
  const navigate = useNavigate();
  const { updateUser } = useAuth();
  const { showToast } = useToast();

  // mode: 'waiting' (original signup tab) | 'verifying' | 'thanks' (opened from email link) | 'error'
  const [status, setStatus] = useState('waiting');
  const [errorMsg, setErrorMsg] = useState('');
  const [resending, setResending] = useState(false);
  const exchangedRef = useRef(false);

  // 1. Handle the tab opened FROM the confirmation email link → show Thank You page
  useEffect(() => {
    if (!isSupabaseAuthConfigured || !supabase) return;

    const completeFromEmailLink = async (accessToken) => {
      if (!accessToken || exchangedRef.current) return;
      exchangedRef.current = true;
      setStatus('verifying');
      try {
        const res = await api.verifyEmail(accessToken);
        setToken(res.token);
        updateUser(res.user);
        await supabase.auth.signOut().catch(() => {});
        window.history.replaceState({}, document.title, window.location.pathname);
        setStatus('thanks');
      } catch (err) {
        exchangedRef.current = false;
        setStatus('error');
        setErrorMsg(err.message || 'Could not verify your email link.');
      }
    };

    const hasParams =
      window.location.hash.includes('access_token=') ||
      window.location.search.includes('code=') ||
      window.location.hash.includes('type=signup');

    if (!hasParams) return;

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.access_token) {
        completeFromEmailLink(session.access_token);
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      if (data?.session?.access_token) {
        completeFromEmailLink(data.session.access_token);
      }
    });

    return () => {
      sub?.subscription?.unsubscribe();
    };
  }, [updateUser]);

  // 2. On the ORIGINAL waiting tab, silently poll until confirmed → auto-open /dashboard!
  useEffect(() => {
    if (status !== 'waiting' || !email) return;
    const pollSecret = sessionStorage.getItem('soulscript_verify_poll');
    if (!pollSecret) return;

    let cancelled = false;
    const intervalId = window.setInterval(async () => {
      if (cancelled) return;
      try {
        const res = await api.checkConfirmation(email, pollSecret);
        if (!cancelled && res?.confirmed && res?.token && res?.user) {
          sessionStorage.removeItem('soulscript_verify_poll');
          setToken(res.token);
          updateUser(res.user);
          showToast(`Email confirmed! Welcome, ${res.user.displayName}.`, 'success');
          navigate('/dashboard', { replace: true });
        }
      } catch {
        // Keep waiting quietly on transient errors
      }
    }, 4000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [status, email, navigate, showToast, updateUser]);

  const handleResend = async () => {
    if (!email) {
      showToast('Missing email address. Please sign in or sign up again.', 'error');
      return;
    }
    setResending(true);
    try {
      const res = await api.resendConfirmation(email);
      showToast(res.message || 'Confirmation email sent!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not resend email.', 'error');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:py-24">
      <div className="animate-fade-up rounded-3xl border border-line bg-surface p-8 sm:p-10 text-center shadow-lift space-y-5">
        {status === 'thanks' ? (
          <>
            <img
              src="/soulscript-logo.png"
              alt="SoulScript"
              className="mx-auto h-14 w-14 rounded-2xl shadow-sm"
            />
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h1 className="font-display text-3xl font-semibold text-ink">
              Thank you for confirming!
            </h1>
            <p className="text-sm text-muted leading-relaxed">
              Your <span className="font-semibold text-ink">SoulScript</span> account is now verified.
              Please return to your original page — your writer dashboard is opening there automatically.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/dashboard', { replace: true })}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent py-2.5 text-sm font-semibold text-white hover:bg-accent-hover transition-colors"
              >
                <span>Go to your page</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </>
        ) : status === 'verifying' ? (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
            <h1 className="font-display text-3xl font-semibold text-ink">
              Confirming your email…
            </h1>
            <p className="text-sm text-muted">Just a moment while we activate your SoulScript account.</p>
          </>
        ) : (
          <>
            <img
              src="/soulscript-logo.png"
              alt="SoulScript"
              className="mx-auto h-14 w-14 rounded-2xl shadow-sm"
            />
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
              <Mail className="h-6 w-6" />
            </div>
            <h1 className="font-display text-3xl font-semibold text-ink">
              Waiting for confirmation
            </h1>
            <p className="text-sm text-muted leading-relaxed">
              We sent a SoulScript confirmation link to{' '}
              {email ? (
                <span className="font-semibold text-ink">{email}</span>
              ) : (
                'your email address'
              )}
              . Click the link in your email — this page will automatically open your dashboard as
              soon as you confirm.
            </p>

            <div className="inline-flex items-center gap-2 rounded-full bg-elevated px-4 py-1.5 text-xs font-medium text-muted">
              <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
              <span>Listening for confirmation…</span>
            </div>

            {status === 'error' && errorMsg && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-50 dark:bg-rose-950/30 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
                {errorMsg}
              </div>
            )}

            <div className="pt-2 space-y-3">
              {email && (
                <button
                  type="button"
                  disabled={resending}
                  onClick={handleResend}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50 transition-colors"
                >
                  <RefreshCw className={`h-4 w-4 ${resending ? 'animate-spin' : ''}`} />
                  {resending ? 'Sending…' : 'Resend confirmation email'}
                </button>
              )}

              <Link
                to="/auth"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-line bg-paper py-2.5 text-sm font-medium text-ink hover:border-accent transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Sign in
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
