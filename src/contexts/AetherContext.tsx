import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider, testConnection } from '../lib/firebase';
import { fetchSystemHealth } from '../services/aetherApi';
import {
  deleteAllUserData,
  deleteConversation,
  ensureUserProfile,
  exportAllUserData,
  listConversations,
  listRecentActivity,
  logActivity,
  updateUserPreferences,
  updateUserPrivacyConsent,
} from '../services/firestoreService';
import type {
  ActivityEvent,
  Conversation,
  SystemHealthStatus,
  ThemeMode,
  UserProfile,
} from '../types/aether';

interface AetherContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  authError: string | null;
  theme: ThemeMode;
  reducedMotion: boolean;
  preferredLanguage: string;
  systemHealth: SystemHealthStatus | null;
  firestoreReachable: boolean | null;
  conversations: Conversation[];
  recentActivity: ActivityEvent[];
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  setTheme: (theme: ThemeMode) => Promise<void>;
  setReducedMotion: (enabled: boolean) => Promise<void>;
  setPreferredLanguage: (lang: string) => Promise<void>;
  setDisplayName: (name: string) => Promise<void>;
  updateConsents: (consents: {
    memoryRetentionConsent: boolean;
    dataProcessingConsent: boolean;
  }) => Promise<void>;
  refreshUserData: () => Promise<void>;
  removeConversation: (conversationId: string) => Promise<void>;
  exportMyData: () => Promise<void>;
  deleteMyData: () => Promise<void>;
}

const AetherContext = createContext<AetherContextValue | undefined>(undefined);

const LOCAL_THEME_KEY = 'aether_theme_pref';
const LOCAL_REDUCED_MOTION_KEY = 'aether_reduced_motion';

export function AetherProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(LOCAL_THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  });
  const [reducedMotion, setReducedMotionState] = useState<boolean>(() => {
    return localStorage.getItem(LOCAL_REDUCED_MOTION_KEY) === 'true';
  });
  const [preferredLanguage, setPreferredLanguageState] = useState<string>('English');

  const [systemHealth, setSystemHealth] = useState<SystemHealthStatus | null>(null);
  const [firestoreReachable, setFirestoreReachable] = useState<boolean | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [recentActivity, setRecentActivity] = useState<ActivityEvent[]>([]);

  // Apply theme and reduced-motion classes to document root
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(LOCAL_THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    if (reducedMotion) {
      root.classList.add('reduced-motion');
    } else {
      root.classList.remove('reduced-motion');
    }
    localStorage.setItem(LOCAL_REDUCED_MOTION_KEY, String(reducedMotion));
  }, [reducedMotion]);

  // Initial server health and Firestore connectivity probe
  useEffect(() => {
    let active = true;
    fetchSystemHealth()
      .then((health) => {
        if (active) setSystemHealth(health);
      })
      .catch(() => {
        if (active) {
          setSystemHealth({
            status: 'degraded',
            geminiConfigured: false,
            model: 'gemini-4-hydrogen',
            stage: 1,
            timestamp: new Date().toISOString(),
            modules: {
              core: 'live',
              learning: 'planned',
              health: 'planned',
              safety: 'planned',
              communication: 'planned',
              environment: 'planned',
              resources: 'planned',
              decisions: 'planned',
              earth: 'planned',
            },
          });
        }
      });

    testConnection().then((res) => {
      if (active) setFirestoreReachable(res.reachable);
    });

    return () => {
      active = false;
    };
  }, []);

  const loadAuthenticatedUserData = useCallback(async (firebaseUser: User) => {
    const loadedProfile = await ensureUserProfile(firebaseUser);
    setProfile(loadedProfile);
    setThemeState(loadedProfile.theme === 'light' ? 'light' : 'dark');
    setReducedMotionState(Boolean(loadedProfile.reducedMotion));
    setPreferredLanguageState(loadedProfile.preferredLanguage || 'English');

    const [convs, acts] = await Promise.all([
      listConversations(firebaseUser.uid),
      listRecentActivity(firebaseUser.uid),
    ]);
    setConversations(convs);
    setRecentActivity(acts);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthError(null);

      if (!firebaseUser) {
        setProfile(null);
        setConversations([]);
        setRecentActivity([]);
        setAuthReady(true);
        return;
      }

      try {
        await loadAuthenticatedUserData(firebaseUser);
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Unable to load user profile.');
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, [loadAuthenticatedUserData]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user) {
        await logActivity(
          cred.user.uid,
          'system',
          'Authenticated session started',
          'Signed in via Google Identity.',
        ).catch(() => undefined);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign-in was cancelled or failed.';
      setAuthError(message);
      throw err;
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const setTheme = useCallback(
    async (nextTheme: ThemeMode) => {
      setThemeState(nextTheme);
      if (user) {
        await updateUserPreferences(user.uid, { theme: nextTheme });
        setProfile((prev) => (prev ? { ...prev, theme: nextTheme } : prev));
      }
    },
    [user],
  );

  const setReducedMotion = useCallback(
    async (enabled: boolean) => {
      setReducedMotionState(enabled);
      if (user) {
        await updateUserPreferences(user.uid, { reducedMotion: enabled });
        setProfile((prev) => (prev ? { ...prev, reducedMotion: enabled } : prev));
      }
    },
    [user],
  );

  const setPreferredLanguage = useCallback(
    async (lang: string) => {
      setPreferredLanguageState(lang);
      if (user) {
        await updateUserPreferences(user.uid, { preferredLanguage: lang });
        setProfile((prev) => (prev ? { ...prev, preferredLanguage: lang } : prev));
      }
    },
    [user],
  );

  const setDisplayName = useCallback(
    async (name: string) => {
      if (!user) return;
      const trimmed = name.trim().slice(0, 120);
      if (!trimmed) return;
      await updateUserPreferences(user.uid, { displayName: trimmed });
      setProfile((prev) => (prev ? { ...prev, displayName: trimmed } : prev));
    },
    [user],
  );

  const updateConsents = useCallback(
    async (consents: { memoryRetentionConsent: boolean; dataProcessingConsent: boolean }) => {
      if (!user) return;
      await updateUserPrivacyConsent(user.uid, consents);
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              memoryRetentionConsent: consents.memoryRetentionConsent,
              dataProcessingConsent: consents.dataProcessingConsent,
            }
          : prev,
      );
      await logActivity(
        user.uid,
        'privacy',
        'Privacy preferences updated',
        `Conversation retention: ${consents.memoryRetentionConsent ? 'Enabled' : 'Disabled'}, AI processing: ${consents.dataProcessingConsent ? 'Enabled' : 'Disabled'}.`,
      );
      const acts = await listRecentActivity(user.uid);
      setRecentActivity(acts);
    },
    [user],
  );

  const refreshUserData = useCallback(async () => {
    if (!user) return;
    const [convs, acts] = await Promise.all([
      listConversations(user.uid),
      listRecentActivity(user.uid),
    ]);
    setConversations(convs);
    setRecentActivity(acts);
  }, [user]);

  const removeConversation = useCallback(
    async (conversationId: string) => {
      if (!user) return;
      await deleteConversation(user.uid, conversationId);
      setConversations((prev) => prev.filter((c) => c.id !== conversationId));
      await logActivity(user.uid, 'conversation', 'Conversation deleted', `Removed thread ${conversationId.slice(0, 12)}.`);
      const acts = await listRecentActivity(user.uid);
      setRecentActivity(acts);
    },
    [user],
  );

  const exportMyData = useCallback(async () => {
    if (!user) return;
    const bundle = await exportAllUserData(user.uid);
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aether-2500-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    await logActivity(user.uid, 'export', 'Personal data exported', 'Downloaded JSON archive of profile, threads, and logs.');
    const acts = await listRecentActivity(user.uid);
    setRecentActivity(acts);
  }, [user]);

  const deleteMyData = useCallback(async () => {
    if (!user) return;
    await deleteAllUserData(user.uid);
    setConversations([]);
    setRecentActivity([]);
    setProfile(null);
    await signOut(auth);
  }, [user]);

  return (
    <AetherContext.Provider
      value={{
        authReady,
        user,
        profile,
        authError,
        theme,
        reducedMotion,
        preferredLanguage,
        systemHealth,
        firestoreReachable,
        conversations,
        recentActivity,
        signInWithGoogle,
        signOutUser,
        setTheme,
        setReducedMotion,
        setPreferredLanguage,
        setDisplayName,
        updateConsents,
        refreshUserData,
        removeConversation,
        exportMyData,
        deleteMyData,
      }}
    >
      {children}
    </AetherContext.Provider>
  );
}

export function useAether() {
  const ctx = useContext(AetherContext);
  if (!ctx) {
    throw new Error('useAether must be used within AetherProvider.');
  }
  return ctx;
}
