import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Mail, CheckCircle2, RefreshCw, Loader2, ArrowLeft, ShieldAlert, ExternalLink } from 'lucide-react';
import { api, setToken } from '../lib/api';
import { isSupabaseAuthConfigured, supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();
  const email =
    searchParams.get('email') ||
    localStorage.getItem('soulscript_verify_email') ||
    user?.email ||
    '';

  // waiting | verifying | thanks | used | error
  const [status, setStatus] = useState('waiting');
  const [errorMsg, setErrorMsg] = useState('');
  const [resending, setResending] = useState(false);
  const exchangedRef = useRef(false);

  // 1. Tab opened FROM the email confirmation link:
  //    - Detects expired/already-used link errors returned by Supabase (#error=... / ?error=...)
  //    - Marks a fresh link permanently single-use & invalid for any future click
  //    - Signs out of Supabase temporary session (no login leaked on email tab)
  //    - Displays clean "Thank you for confirming" message instructing user to return to their main page
  useEffect(() => {
    const hashStr = window.location.hash.replace(/^#/, '');
    const hashParams = new URLSearchParams(hashStr);
    const searchError = searchParams.get('error') || searchParams.get('error_code');
    const hashError = hashParams.get('error') || hashParams.get('error_code');
    const code = searchParams.get('code');
    const hashAccessToken = hashParams.get('access_token');

    if (searchError || hashError) {
      const desc =
        hashParams.get('error_description') ||
        searchParams.get('error_description') ||
        'This confirmation link has already been used or has expired and is no longer valid.';
      window.history.replaceState({}, document.title, window.location.pathname);
      setStatus('used');
      setErrorMsg(desc.replace(/\+/g, ' '));
      return;
    }

    if (!isSupabaseAuthConfigured || !supabase) return;
    if (!code && !hashAccessToken) return;

    const completeFromEmailLink = async (accessToken) => {
      if (!accessToken || exchangedRef.current) return;
      exchangedRef.current = true;
      setStatus('verifying');
      try {
        await api.verifyEmail(accessToken);
        await supabase.auth.signOut().catch(() => {});
        window.history.replaceState({}, document.title, window.location.pathname);
        setStatus('thanks');
      } catch (err) {
        await supabase.auth.signOut().catch(() => {});
        window.history.replaceState({}, document.title, window.location.pathname);
        if (err?.status === 410 || err?.data?.alreadyUsed) {
          setStatus('used');
          setErrorMsg(err.message || 'This confirmation link has already been used.');
        } else {
          setStatus('error');
          setErrorMsg(err.message || 'This confirmation link is invalid or expired.');
        }
      }
    };

    if (code) {
      supabase.auth.exchangeCodeForSession(code).then(({ data, error }) => {
        if (error) {
          console.error('[Email confirmation code exchange failed]', error);
          window.history.replaceState({}, document.title, window.location.pathname);
          setStatus('used');
          setErrorMsg(error.message || 'This confirmation link has already been used or is no longer valid.');
          return;
        }
        if (data?.session?.access_token) {
          completeFromEmailLink(data.session.access_token);
        }
      });
    } else if (hashAccessToken) {
      completeFromEmailLink(hashAccessToken);
    }

    // Always listen to Supabase auth state on /verify-email because createClient()
    // may consume #access_token= or ?code= from the URL BEFORE this effect runs.
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'USER_UPDATED') && session?.access_token) {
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
  }, [searchParams]);

  // 2. Original "waiting for confirmation" tab (AND Android APK):
  //    - Uses localStorage so switching to Gmail on Android never loses pollSecret
  //    - Checks immediately on mount, on app resume (appStateChange), on tab focus,
  //      and every 3s while visible → auto-opens /dashboard as soon as confirmed!
  useEffect(() => {
    if (status !== 'waiting' || !email) return;
    const pollSecret = localStorage.getItem('soulscript_verify_poll');
    if (!pollSecret) return;

    let cancelled = false;
    let checking = false;

    const checkNow = async () => {
      if (cancelled || checking) return;
      checking = true;
      try {
        const res = await api.checkConfirmation(email, pollSecret);
        if (!cancelled && res?.confirmed && res?.token && res?.user) {
          localStorage.removeItem('soulscript_verify_poll');
          localStorage.removeItem('soulscript_verify_email');
          setToken(res.token);
          updateUser(res.user);
          showToast(`Email confirmed! Welcome, ${res.user.displayName}.`, 'success');
          navigate('/dashboard', { replace: true });
        }
      } catch {
        // Continue waiting quietly
      } finally {
        checking = false;
      }
    };

    checkNow();
    const intervalId = window.setInterval(checkNow, 3000);

    const handleVisible = () => {
      if (document.visibilityState === 'visible') checkNow();
    };
    document.addEventListener('visibilitychange', handleVisible);
    window.addEventListener('focus', checkNow);

    let appStateHandle = null;
    if (Capacitor.isNativePlatform()) {
      CapApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) checkNow();
      }).then((h) => {
        appStateHandle = h;
      });
    }

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisible);
      window.removeEventListener('focus', checkNow);
      appStateHandle?.remove?.();
    };
  }, [status, email, navigate, showToast, updateUser]);

  const handleResend = async () => {
    if (!email) {
      showToast('Missing email address. Please sign in or sign up again.', 'error');
      return;
    }
    setResending(true);
    try {
      const res = user?.needsEmailVerification
        ? await api.requestLegacyVerification()
        : await api.resendConfirmation(email);
      if (res?.pollSecret) {
        localStorage.setItem('soulscript_verify_poll', res.pollSecret);
        localStorage.setItem('soulscript_verify_email', res?.email || email);
      }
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
              Your email has been verified and this confirmation link is now invalid for security.
              Please close this page and return to your <span className="font-semibold text-ink">SoulScript</span> app or tab — your dashboard is opening there automatically.
            </p>
            {!Capacitor.isNativePlatform() && (
              <a
                href="soulscript://auth/confirmed"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent py-2.5 text-sm font-semibold text-white hover:bg-accent-hover transition-colors"
              >
                <ExternalLink className="h-4 w-4" />
                Open SoulScript App
              </a>
            )}
          </>
        ) : status === 'used' ? (
          <>
            <img
              src="/soulscript-logo.png"
              alt="SoulScript"
              className="mx-auto h-14 w-14 rounded-2xl shadow-sm"
            />
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <h1 className="font-display text-3xl font-semibold text-ink">
              Link no longer valid
            </h1>
            <p className="text-sm text-muted leading-relaxed">
              {errorMsg || 'This confirmation link has already been used and is no longer valid.'}
            </p>
            <Link
              to="/auth"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent py-2.5 text-sm font-semibold text-white hover:bg-accent-hover transition-colors"
            >
              Sign in to SoulScript
            </Link>
          </>
        ) : status === 'verifying' ? (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
            <h1 className="font-display text-3xl font-semibold text-ink">
              Confirming your email…
            </h1>
            <p className="text-sm text-muted">Just a moment while we verify your account.</p>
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
              <span>Waiting for email confirmation…</span>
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
