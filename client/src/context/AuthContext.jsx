import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi, progressApi, userApi, flashcardApi } from '../services/api';
import {
  getCompletedTopics,
  getBookmarks,
  getFlashcardProgress,
  getCodingProgress,
  getSQLProgress,
  getMockInterviewProgress,
  getLastStudiedTopic,
  hydrateLocalFromCloud,
  getPendingFlashcardReviews,
  removePendingFlashcardReviews,
  applyServerFlashcardSchedules,
  getAuthOwnerId,
  setAuthOwnerId,
  clearUserScopedStorage,
} from '../utils/storage';
import { allMarkdownTopics } from '../contentRegistry';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const hydrateCloudProgress = useCallback(async () => {
    try {
      const res = await progressApi.getProgress();
      if (res?.success && res.progress) {
        hydrateLocalFromCloud(res.progress);
      }

      // Sync any pending offline flashcard reviews first, then hydrate server SM-2 schedules
      const pendingEvents = getPendingFlashcardReviews();
      if (pendingEvents.length > 0) {
        const syncRes = await flashcardApi.syncReviews(pendingEvents);
        if (syncRes?.success) {
          removePendingFlashcardReviews(pendingEvents.map((e) => e.clientEventId));
          if (syncRes.schedules) {
            applyServerFlashcardSchedules(syncRes.schedules);
          }
        }
      } else {
        const fcStats = await flashcardApi.getStats().catch(() => null);
        if (fcStats?.success && fcStats.schedules) {
          applyServerFlashcardSchedules(fcStats.schedules);
        }
      }
    } catch (err) {
      console.warn('[Auth] Failed to hydrate cloud progress:', err.message);
    }
  }, []);

  // Check existing session on application startup
  const checkSession = useCallback(async () => {
    try {
      setLoading(true);
      const data = await authApi.getMe();
      if (data.authenticated && data.user) {
        const nextOwnerId = String(data.user.id || data.user._id || data.user.googleSub || '');
        const prevOwner = getAuthOwnerId();
        if (prevOwner && prevOwner !== nextOwnerId) {
          clearUserScopedStorage();
        }
        setAuthOwnerId(nextOwnerId);
        setUser(data.user);
        await hydrateCloudProgress();
      } else {
        setUser(null);
      }
      setAuthError(null);
    } catch (err) {
      // Backend may be offline or unreachable in local-only mode
      console.info('[Auth] Guest / offline session active.');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [hydrateCloudProgress]);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  useEffect(() => {
    const handleExpired = () => {
      console.info('[Auth] Server session expired. Resetting authenticated state.');
      clearUserScopedStorage();
      setUser(null);
    };
    window.addEventListener('interview_session_expired', handleExpired);
    return () => window.removeEventListener('interview_session_expired', handleExpired);
  }, []);

  /**
   * Migrate anonymous localStorage data to backend on login
   */
  const migrateLocalProgress = async () => {
    try {
      const localCompleted = getCompletedTopics();
      const localBookmarks = getBookmarks();
      const localFlashcards = getFlashcardProgress();
      const localCoding = getCodingProgress();
      const localSql = getSQLProgress();
      const localMock = getMockInterviewProgress();
      const lastTopic = getLastStudiedTopic();

      const hasLocalData =
        localCompleted.length > 0 ||
        localBookmarks.length > 0 ||
        localFlashcards.known.length > 0 ||
        localFlashcards.needsRevision.length > 0 ||
        localCoding.solved.length > 0 ||
        localCoding.forReview.length > 0 ||
        Object.keys(localCoding.notes || {}).length > 0 ||
        localSql.solved.length > 0 ||
        Object.keys(localSql.savedQueries || {}).length > 0 ||
        Number(localMock.completedSessions || 0) > 0;

      if (hasLocalData) {
        console.log('[Auth] Syncing local anonymous progress to cloud MongoDB profile...');
        const lessonIdsSet = new Set(allMarkdownTopics.map((t) => t.id));
        const bookmarkedLessonIds = localBookmarks.filter((id) => lessonIdsSet.has(id));
        const bookmarkedQuestionIds = localBookmarks.filter((id) => !lessonIdsSet.has(id));

        await progressApi.syncProgress({
          completedLessonIds: localCompleted,
          bookmarkedLessonIds,
          bookmarkedQuestionIds,
          flashcardProgress: localFlashcards,
          codingSolvedIds: localCoding.solved,
          codingForReviewIds: localCoding.forReview,
          codingNotes: localCoding.notes || {},
          sqlSolvedIds: localSql.solved,
          sqlSavedQueries: localSql.savedQueries || {},
          mockProgress: localMock,
          lastVisitedLessonId: lastTopic ? lastTopic.id : undefined,
        });
      }

      // Sync anonymous/offline spaced-repetition events idempotently via clientEventId
      const pendingFlashcards = getPendingFlashcardReviews();
      if (pendingFlashcards.length > 0) {
        const fcSyncRes = await flashcardApi.syncReviews(pendingFlashcards);
        if (fcSyncRes?.success) {
          removePendingFlashcardReviews(pendingFlashcards.map((e) => e.clientEventId));
          if (fcSyncRes.schedules) {
            applyServerFlashcardSchedules(fcSyncRes.schedules);
          }
        }
      }
    } catch (err) {
      console.warn('[Auth] Failed to sync local progress on login:', err.message);
    }
  };

  /**
   * Log in with verified Google ID Token
   */
  const loginWithGoogle = async (idToken) => {
    try {
      setLoading(true);
      setAuthError(null);
      const res = await authApi.loginWithGoogle(idToken);

      if (res.success && res.user) {
        const nextOwnerId = String(res.user.id || res.user._id || res.user.googleSub || '');
        const prevOwner = getAuthOwnerId();
        if (prevOwner && prevOwner !== nextOwnerId) {
          clearUserScopedStorage();
        }
        setAuthOwnerId(nextOwnerId);
        setUser(res.user);

        // Synchronize anonymous/same-user local data to MongoDB, then hydrate merged cloud state
        await migrateLocalProgress();
        await hydrateCloudProgress();

        // Refresh UI state
        window.dispatchEvent(new Event('interview_storage_updated'));
        return res.user;
      } else {
        throw new Error(res.error || 'Authentication failed');
      }
    } catch (err) {
      console.error('[Auth] Login error:', err);
      const message = err.message || 'Failed to authenticate with Google';
      setAuthError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Sign out and invalidate session
   */
  const logout = async () => {
    try {
      setLoading(true);
      await authApi.logout();
    } catch (err) {
      console.warn('[Auth] Logout warning:', err.message);
    } finally {
      clearUserScopedStorage();
      setUser(null);
      setLoading(false);
    }
  };

  /**
   * Update preferences on backend
   */
  const updatePreferences = async (newPreferences) => {
    if (!user) return;
    try {
      const res = await userApi.updatePreferences(newPreferences);
      if (res.success) {
        setUser((prev) => ({
          ...prev,
          preferences: { ...prev.preferences, ...res.preferences },
        }));
      }
    } catch (err) {
      console.error('[Auth] Failed to update preferences:', err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        loading,
        authError,
        loginWithGoogle,
        logout,
        updatePreferences,
        refreshSession: checkSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
