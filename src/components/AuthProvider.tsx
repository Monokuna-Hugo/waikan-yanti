'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  activateProAction,
  getCurrentUserAction,
  logoutAction,
} from '@/app/auth-actions';
import type { PublicUser } from '@/lib/auth/types';
import { activatePro, getQuotaStatus } from '@/lib/quota';

export type { PublicUser };

type AuthContextValue = {
  user: PublicUser | null;
  loading: boolean;
  guestPro: boolean;
  guestRemaining: number;
  pro: boolean;
  remaining: number;
  refresh: () => Promise<void>;
  /** Apply user from login/register without an extra server round-trip */
  setUser: (user: PublicUser | null) => void;
  logout: () => Promise<void>;
  activateProLocalOrServer: () => Promise<string | null>;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  authModalMode: 'login' | 'register';
  setAuthModalMode: (mode: 'login' | 'register') => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [guestPro, setGuestPro] = useState(false);
  const [guestRemaining, setGuestRemaining] = useState(1);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>(
    'login',
  );

  const refreshGuest = useCallback(() => {
    const status = getQuotaStatus();
    setGuestPro(status.isPro);
    setGuestRemaining(
      status.isPro ? Number.POSITIVE_INFINITY : status.remaining,
    );
  }, []);

  const refresh = useCallback(async () => {
    try {
      const u = await getCurrentUserAction();
      setUser(u);
    } catch {
      setUser(null);
    } finally {
      refreshGuest();
      setLoading(false);
    }
  }, [refreshGuest]);

  const applyUser = useCallback(
    (u: PublicUser | null) => {
      setUser(u);
      refreshGuest();
      setLoading(false);
    },
    [refreshGuest],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    await logoutAction();
    setUser(null);
    refreshGuest();
  }, [refreshGuest]);

  const activateProLocalOrServer = useCallback(async () => {
    if (user) {
      const res = await activateProAction();
      if (res.error) return res.error;
      if (res.user) setUser(res.user);
      return null;
    }
    activatePro();
    refreshGuest();
    return null;
  }, [user, refreshGuest]);

  const value = useMemo<AuthContextValue>(() => {
    const pro = user ? user.isPro : guestPro;
    const remaining = user
      ? user.isPro
        ? Number.POSITIVE_INFINITY
        : user.remaining
      : guestRemaining;
    return {
      user,
      loading,
      guestPro,
      guestRemaining,
      pro,
      remaining,
      refresh,
      setUser: applyUser,
      logout,
      activateProLocalOrServer,
      authModalOpen,
      setAuthModalOpen,
      authModalMode,
      setAuthModalMode,
    };
  }, [
    user,
    loading,
    guestPro,
    guestRemaining,
    refresh,
    applyUser,
    logout,
    activateProLocalOrServer,
    authModalOpen,
    authModalMode,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
