import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { api, getToken, setToken } from '../lib/api';
import { isSupabaseAuthConfigured, supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [oauthRedirectUser, setOauthRedirectUser] = useState(null);
  const exchangingRef = useRef(false);

  const loadSession = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api.me();
      setUser(data.user);
    } catch {
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  // Global Supabase OAuth listener — catches Google redirects on ANY route (/, /auth, etc.)
  useEffect(() => {
    if (!isSupabaseAuthConfigured || !supabase) return;

    const exchangeSession = async (session) => {
      if (!session?.access_token || exchangingRef.current) return;
      // Never intercept email-confirmation links on /verify-email (handled by VerifyEmailPage)
      if (window.location.pathname === '/verify-email') return;
      // Never intercept password recovery links on /auth?mode=reset (handled by AuthPage)
      if (
        window.location.search.includes('mode=reset') ||
        window.location.hash.includes('type=recovery')
      ) {
        return;
      }
      // Only exchange when we just returned from OAuth (URL has auth params or no app token yet)
      const hasOAuthParams =
        window.location.hash.includes('access_token=') ||
        window.location.search.includes('code=') ||
        sessionStorage.getItem('soulscript_oauth_pending') === '1';
      if (!hasOAuthParams && getToken()) return;

      exchangingRef.current = true;
      try {
        sessionStorage.removeItem('soulscript_oauth_pending');
        const res = await api.googleAuth({ accessToken: session.access_token });
        setToken(res.token);
        setUser(res.user);
        setOauthRedirectUser(res.user);
        await supabase.auth.signOut().catch(() => {});
        // Clean hash/code from browser URL cleanly
        if (window.location.hash.includes('access_token=') || window.location.search.includes('code=')) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      } catch (err) {
        console.error('[Google OAuth exchange failed]', err);
        sessionStorage.removeItem('soulscript_oauth_pending');
      } finally {
        exchangingRef.current = false;
        setLoading(false);
      }
    };

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session?.access_token) {
        exchangeSession(session);
      }
    });

    const webOAuthCode = window.location.searchParams?.get?.('code') ||
      new URLSearchParams(window.location.search).get('code');
    if (
      window.location.pathname !== '/verify-email' &&
      webOAuthCode &&
      sessionStorage.getItem('soulscript_oauth_pending') === '1'
    ) {
      supabase.auth.exchangeCodeForSession(webOAuthCode).then(({ data, error }) => {
        if (error) {
          console.error('[Google OAuth code exchange failed]', error);
          sessionStorage.removeItem('soulscript_oauth_pending');
          return;
        }
        if (data?.session) exchangeSession(data.session);
      });
    }

    supabase.auth.getSession().then(({ data }) => {
      if (data?.session?.access_token) {
        exchangeSession(data.session);
      }
    });

    return () => {
      subscription?.subscription?.unsubscribe();
    };
  }, []);

  // Native Android APK deep-link listener (soulscript://auth/callback)
  useEffect(() => {
    if (!Capacitor.isNativePlatform() || !isSupabaseAuthConfigured || !supabase) return;

    let listenerHandle = null;

    const handleDeepLink = async (event) => {
      const urlStr = event?.url || '';
      if (!urlStr.startsWith('soulscript://auth')) return;

      await Browser.close().catch(() => {});

      try {
        const parsed = new URL(urlStr);
        const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''));
        const accessTokenFromHash = hashParams.get('access_token');
        const refreshTokenFromHash = hashParams.get('refresh_token');
        const code = parsed.searchParams.get('code');

        let accessToken = accessTokenFromHash;

        if (!accessToken && code) {
          const { data, error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
          accessToken = data?.session?.access_token;
        } else if (accessToken && refreshTokenFromHash) {
          await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshTokenFromHash,
          }).catch(() => {});
        }

        if (!accessToken) return;

        exchangingRef.current = true;
        sessionStorage.removeItem('soulscript_oauth_pending');
        const res = await api.googleAuth({ accessToken });
        setToken(res.token);
        setUser(res.user);
        setOauthRedirectUser(res.user);
        await supabase.auth.signOut().catch(() => {});
      } catch (err) {
        console.error('[Native OAuth callback failed]', err);
        sessionStorage.removeItem('soulscript_oauth_pending');
      } finally {
        exchangingRef.current = false;
        setLoading(false);
      }
    };

    CapApp.addListener('appUrlOpen', handleDeepLink).then((handle) => {
      listenerHandle = handle;
    });

    return () => {
      listenerHandle?.remove?.();
    };
  }, []);

  const clearOauthRedirect = useCallback(() => {
    setOauthRedirectUser(null);
  }, []);

  const login = async (credentials) => {
    const data = await api.login(credentials);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const signup = async (payload) => {
    const data = await api.signup(payload);
    if (data.requiresEmailConfirmation) {
      if (data.pollSecret) {
        localStorage.setItem('soulscript_verify_poll', data.pollSecret);
        localStorage.setItem('soulscript_verify_email', data.email || payload.email || '');
      }
      return {
        requiresEmailConfirmation: true,
        email: data.email,
        pollSecret: data.pollSecret || '',
        message: data.message,
      };
    }
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const googleLogin = async (payload) => {
    const data = await api.googleAuth(payload);
    setToken(data.token);
    setUser(data.user);
    return data;
  };

  const logout = async () => {
    try {
      await api.logout();
    } catch {
      // Ignore network errors on logout
    }
    setToken(null);
    setUser(null);
  };

  const updateUser = (nextUser) => {
    setUser(nextUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        oauthRedirectUser,
        clearOauthRedirect,
        login,
        signup,
        googleLogin,
        logout,
        updateUser,
        refreshUser: loadSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
