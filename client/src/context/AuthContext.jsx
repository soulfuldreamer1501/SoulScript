import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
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

    supabase.auth.getSession().then(({ data }) => {
      if (data?.session?.access_token) {
        exchangeSession(data.session);
      }
    });

    return () => {
      subscription?.subscription?.unsubscribe();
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
