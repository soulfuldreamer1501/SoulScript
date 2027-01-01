import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { Feather, ArrowRight, KeyRound, Mail, User, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import { isSupabaseAuthConfigured, supabase } from '../lib/supabase';

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode =
    searchParams.get('mode') === 'signup'
      ? 'signup'
      : searchParams.get('mode') === 'forgot'
      ? 'forgot'
      : searchParams.get('mode') === 'reset' || window.location.hash.includes('type=recovery')
      ? 'reset'
      : 'login';
  const nextUrl = searchParams.get('next') || '/';

  const [mode, setMode] = useState(initialMode); // login | signup | forgot | reset
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [infoMessage, setInfoMessage] = useState('');

  const { login, signup, googleLogin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  // Capture Supabase password recovery access_token when user clicks the reset email link
  useEffect(() => {
    const hashStr = window.location.hash.replace(/^#/, '');
    const hashParams = new URLSearchParams(hashStr);
    const hashError = hashParams.get('error') || hashParams.get('error_code');
    const searchError = searchParams.get('error') || searchParams.get('error_code');

    if ((searchParams.get('mode') === 'reset' || hashParams.get('type') === 'recovery') && (hashError || searchError)) {
      const desc =
        hashParams.get('error_description') ||
        searchParams.get('error_description') ||
        'This password reset link has expired or already been used. Please request a new one.';
      showToast(desc.replace(/\+/g, ' '), 'error');
      setMode('forgot');
      window.history.replaceState({}, document.title, '/auth?mode=forgot');
      return;
    }

    // Grab access_token immediately if still present in URL hash
    const hashToken = hashParams.get('access_token');
    if (hashToken && (hashParams.get('type') === 'recovery' || searchParams.get('mode') === 'reset')) {
      setResetToken(hashToken);
      setMode('reset');
    }

    if (!isSupabaseAuthConfigured || !supabase) return;
    if (
      mode !== 'reset' &&
      !window.location.hash.includes('type=recovery') &&
      searchParams.get('mode') !== 'reset'
    ) {
      return;
    }

    const code = searchParams.get('code');
    if (code) {
      supabase.auth.exchangeCodeForSession(code).then(({ data }) => {
        if (data?.session?.access_token) {
          setResetToken(data.session.access_token);
          setMode('reset');
        }
      }).catch(() => {});
    }

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session?.access_token) {
        setResetToken(session.access_token);
        setMode('reset');
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      if (data?.session?.access_token) {
        setResetToken(data.session.access_token);
        setMode('reset');
      }
    });

    return () => {
      sub?.subscription?.unsubscribe();
    };
  }, [mode, searchParams, showToast]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login({ identifier: identifier.trim(), password });
      showToast(`Welcome back, ${user.displayName}!`, 'success');
      navigate(searchParams.get('next') || '/dashboard', { replace: true });
    } catch (err) {
      if (err?.data?.requiresEmailConfirmation) {
        const targetEmail = err.data.email || identifier.trim();
        showToast('Please confirm your email first.', 'info');
        navigate(`/verify-email?email=${encodeURIComponent(targetEmail)}`, { replace: true });
        return;
      }
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const result = await signup({
        username: username.trim(),
        displayName: displayName.trim() || username.trim(),
        email: email.trim(),
        password,
      });
      if (result?.requiresEmailConfirmation) {
        showToast('Check your email to confirm your account!', 'success');
        navigate(`/verify-email?email=${encodeURIComponent(result.email || email.trim())}`, {
          replace: true,
        });
        return;
      }
      showToast(`Welcome to SoulScript, @${result.username}!`, 'success');
      navigate(searchParams.get('next') || '/dashboard', { replace: true });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setSubmitting(true);
    try {
      if (isSupabaseAuthConfigured && supabase) {
        sessionStorage.setItem('soulscript_oauth_pending', '1');

        if (Capacitor.isNativePlatform()) {
          // Stay inside the Android APK using custom deep-link callback
          const { data, error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
              redirectTo: 'soulscript://auth/callback',
              skipBrowserRedirect: true,
            },
          });
          if (error) throw error;
          if (data?.url) {
            await Browser.open({ url: data.url });
          }
          setSubmitting(false);
          return;
        }

        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: `${window.location.origin}/auth`,
          },
        });
        if (error) {
          sessionStorage.removeItem('soulscript_oauth_pending');
          throw error;
        }
        return; // Browser redirects to Google
      }
      const res = await googleLogin();
      showToast(`Signed in as ${res.user.displayName}.`, 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      showToast(err.message, 'error');
      setSubmitting(false);
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setInfoMessage('');
    try {
      const res = await api.forgotPassword(email.trim());
      setInfoMessage(res.message);
      showToast('Check your email for the reset link!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast('Passwords do not match.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      let tokenToUse = resetToken;
      if (!tokenToUse && isSupabaseAuthConfigured && supabase) {
        const { data } = await supabase.auth.getSession();
        tokenToUse = data?.session?.access_token || '';
      }
      if (!tokenToUse) {
        showToast('Reset link is missing or expired. Please request a new reset email.', 'error');
        setMode('forgot');
        return;
      }

      const res = await api.resetPassword({ accessToken: tokenToUse, password: newPassword });
      if (isSupabaseAuthConfigured && supabase) {
        await supabase.auth.signOut().catch(() => {});
      }
      window.history.replaceState({}, document.title, '/auth');
      showToast(res.message, 'success');
      setMode('login');
      setPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setResetToken('');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:py-16">
      <div className="grid gap-10 lg:grid-cols-12 items-center">
        {/* Literary Left Column */}
        <div className="hidden lg:block lg:col-span-6 space-y-6 pr-8">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-white">
              <Feather className="h-5 w-5" />
            </div>
            <span className="font-display text-2xl font-semibold text-ink">SoulScript</span>
          </Link>
          <h1 className="font-display text-5xl font-semibold text-ink leading-[1.1]">
            Every great story begins with an <span className="italic text-accent">honest line.</span>
          </h1>
          <p className="text-base text-muted leading-relaxed">
            Create your unique writer handle, save drafts privately, publish to curious readers,
            and bookmark the pieces that linger long after you close the tab.
          </p>
        </div>

        {/* Auth Card */}
        <div className="lg:col-span-6">
          <div className="rounded-3xl border border-line bg-surface p-6 sm:p-9 shadow-lift animate-fade-up">
            <div className="mb-6">
              <h2 className="font-display text-3xl font-semibold text-ink">
                {mode === 'login'
                  ? 'Welcome back'
                  : mode === 'signup'
                  ? 'Create your account'
                  : mode === 'forgot'
                  ? 'Reset your password'
                  : 'Choose a new password'}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {mode === 'login'
                  ? 'Sign in to write, like, comment, and follow writers.'
                  : mode === 'signup'
                  ? 'Pick a unique username and start sharing your stories.'
                  : mode === 'forgot'
                  ? 'Enter your email and we will prepare a reset link.'
                  : 'Paste your reset token and enter a new password.'}
              </p>
            </div>

            {infoMessage && (
              <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-200">
                {infoMessage}
              </div>
            )}

            {(mode === 'login' || mode === 'signup') && (
              <>
                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2.5 rounded-full border border-line bg-paper py-2.5 text-sm font-medium text-ink hover:border-accent transition-colors"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  Continue with Google
                </button>
                <div className="my-5 flex items-center gap-3 text-xs text-muted">
                  <div className="h-px flex-1 bg-line" />
                  <span>or with email / username</span>
                  <div className="h-px flex-1 bg-line" />
                </div>
              </>
            )}

            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1.5">
                    Username or email
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="elena_vance or you@example.com"
                      className="w-full rounded-xl border border-line bg-paper pl-10 pr-4 py-2.5 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-muted">Password</label>
                    <button
                      type="button"
                      onClick={() => setMode('forgot')}
                      className="text-xs font-medium text-accent hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-line bg-paper pl-10 pr-4 py-2.5 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50 transition-colors"
                >
                  <span>{submitting ? 'Signing in…' : 'Log in'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}

            {mode === 'signup' && (
              <form onSubmit={handleSignup} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-muted mb-1.5">Username</label>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="your_handle"
                      className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-muted mb-1.5">Display name</label>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Your Name"
                      className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted mb-1.5">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-line bg-paper pl-10 pr-4 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted mb-1.5">
                    Password (min 8 characters)
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a strong password"
                      className="w-full rounded-xl border border-line bg-paper pl-10 pr-4 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50 transition-colors"
                >
                  <span>{submitting ? 'Creating account…' : 'Create account'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <p className="text-center text-[11px] leading-relaxed text-muted">
                  By clicking <span className="font-medium text-ink">Create account</span>, you agree
                  to our{' '}
                  <Link
                    to="/terms"
                    className="font-medium text-accent hover:underline"
                  >
                    Terms &amp; Conditions
                  </Link>
                  .
                </p>
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={handleForgot} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1.5">Email address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-line bg-paper pl-10 pr-4 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-accent py-3 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
                >
                  {submitting ? 'Preparing reset…' : 'Send reset instructions'}
                </button>
              </form>
            )}

            {mode === 'reset' && (
              <form onSubmit={handleReset} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1.5">New password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted mb-1.5">Confirm new password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    className="w-full rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-accent py-3 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
                >
                  {submitting ? 'Updating…' : 'Update password'}
                </button>
              </form>
            )}

            <div className="mt-6 pt-5 border-t border-line text-center text-sm text-muted">
              {mode === 'login' ? (
                <>
                  New to SoulScript?{' '}
                  <button
                    type="button"
                    onClick={() => setMode('signup')}
                    className="font-semibold text-accent hover:underline"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => setMode('login')}
                    className="font-semibold text-accent hover:underline"
                  >
                    Log in
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
