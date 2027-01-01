import React, { useState, useCallback, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import MobileBottomNav from './components/MobileBottomNav';
import NativeNotificationBridge from './components/NativeNotificationBridge';
import MandatoryVerifyModal from './components/MandatoryVerifyModal';
import AuthGuard from './components/AuthGuard';
import SplashScreen from './components/SplashScreen';
import HomePage from './pages/HomePage';
import ExplorePage from './pages/ExplorePage';
import CategoriesPage from './pages/CategoriesPage';
import StoryReadPage from './pages/StoryReadPage';
import StoryEditorPage from './pages/StoryEditorPage';
import ProfilePage from './pages/ProfilePage';
import BookmarksPage from './pages/BookmarksPage';
import DashboardPage from './pages/DashboardPage';
import AuthPage from './pages/AuthPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import TermsPage from './pages/TermsPage';
import CommunityPage from './pages/CommunityPage';
import TemplatesPage from './pages/TemplatesPage';
import NotFoundPage from './pages/NotFoundPage';

function OAuthRedirectWatcher() {
  const { oauthRedirectUser, clearOauthRedirect } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (!oauthRedirectUser) return;
    showToast(`Welcome, ${oauthRedirectUser.displayName}!`, 'success');
    clearOauthRedirect();
    navigate('/dashboard', { replace: true });
  }, [oauthRedirectUser, clearOauthRedirect, navigate, showToast]);

  return null;
}

export default function App() {
  const isReturningFromOAuth =
    typeof window !== 'undefined' &&
    (window.location.pathname === '/verify-email' ||
      window.location.hash.includes('access_token=') ||
      window.location.search.includes('code=') ||
      sessionStorage.getItem('soulscript_oauth_pending') === '1');

  const [showSplash, setShowSplash] = useState(!isReturningFromOAuth);
  const handleSplashFinish = useCallback(() => setShowSplash(false), []);

  const isNativeApp = Capacitor.isNativePlatform();

  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          {showSplash && <SplashScreen onFinish={handleSplashFinish} />}
          <BrowserRouter>
            <OAuthRedirectWatcher />
            <NativeNotificationBridge />
            <MandatoryVerifyModal />
            <div className="flex min-h-screen flex-col bg-paper text-ink">
              <Navbar />
              <main className={`flex-1 ${isNativeApp ? 'pb-24' : ''}`}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/explore" element={<ExplorePage />} />
                  <Route path="/categories" element={<CategoriesPage />} />
                  <Route path="/templates" element={<TemplatesPage />} />
                  <Route path="/story/:slug" element={<StoryReadPage />} />
                  <Route path="/profile/:username" element={<ProfilePage />} />
                  <Route path="/auth" element={<AuthPage />} />
                  <Route path="/verify-email" element={<VerifyEmailPage />} />
                  <Route path="/terms" element={<TermsPage />} />
                  <Route path="/community" element={<CommunityPage />} />
                  <Route
                    path="/dashboard"
                    element={
                      <AuthGuard>
                        <DashboardPage />
                      </AuthGuard>
                    }
                  />
                  <Route
                    path="/write"
                    element={
                      <AuthGuard>
                        <StoryEditorPage />
                      </AuthGuard>
                    }
                  />
                  <Route
                    path="/bookmarks"
                    element={
                      <AuthGuard>
                        <BookmarksPage />
                      </AuthGuard>
                    }
                  />
                  <Route path="/not-found" element={<NotFoundPage />} />
                  <Route path="*" element={<HomePage />} />
                </Routes>
              </main>
              {!isNativeApp && <Footer />}
              <MobileBottomNav />
            </div>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
