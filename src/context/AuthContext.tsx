import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import {
  isSupabaseConfigured,
  supabase,
  SUPABASE_UNCONFIGURED_MESSAGE,
} from '../services/supabase';
import type { AdminUserRecord } from '../types/database';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  adminRecord: AdminUserRecord | null;
  isAdmin: boolean;
  isConfigured: boolean;
  loading: boolean;
  authError: string | null;
  clearError: () => void;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  refreshAdminCheck: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchActiveAdminRecord(userId: string): Promise<AdminUserRecord | null> {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('admin_users')
    .select('user_id, role, is_active, notes, created_at')
    .eq('user_id', userId)
    .eq('is_active', true)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return data as AdminUserRecord;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [adminRecord, setAdminRecord] = useState<AdminUserRecord | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);

  const verifySessionAdmin = useCallback(async (nextSession: Session | null) => {
    setSession(nextSession);

    if (!nextSession?.user) {
      setAdminRecord(null);
      setLoading(false);
      return false;
    }

    const record = await fetchActiveAdminRecord(nextSession.user.id);
    setAdminRecord(record);
    setLoading(false);
    return Boolean(record);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!isMounted) return;
        if (error) {
          setAuthError('Unable to verify your session. Please sign in again.');
          setLoading(false);
          return;
        }
        void verifySessionAdmin(data.session);
      })
      .catch(() => {
        if (!isMounted) return;
        setAuthError('Unable to reach the authentication service.');
        setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) return;
      void verifySessionAdmin(nextSession);
    });

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, [verifySessionAdmin]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      setAuthError(null);

      if (!supabase) {
        setAuthError(SUPABASE_UNCONFIGURED_MESSAGE);
        return { ok: false, error: SUPABASE_UNCONFIGURED_MESSAGE };
      }

      const trimmedEmail = email.trim();
      if (!trimmedEmail || !password) {
        const message = 'Please enter both your email address and password.';
        setAuthError(message);
        return { ok: false, error: message };
      }

      setLoading(true);
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error || !data.session?.user) {
        const message =
          error?.message || 'Invalid email or password. Please check your credentials.';
        setLoading(false);
        setAuthError(message);
        return { ok: false, error: message };
      }

      const record = await fetchActiveAdminRecord(data.session.user.id);
      if (!record) {
        // Authenticated user is not authorized as an administrator: revoke session immediately.
        await supabase.auth.signOut();
        setSession(null);
        setAdminRecord(null);
        setLoading(false);
        const message =
          'This account does not have administrator access. Contact the store owner to authorize your account.';
        setAuthError(message);
        return { ok: false, error: message };
      }

      setSession(data.session);
      setAdminRecord(record);
      setLoading(false);
      return { ok: true };
    },
    []
  );

  const signOut = useCallback(async () => {
    setAuthError(null);
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setAdminRecord(null);
  }, []);

  const refreshAdminCheck = useCallback(async (): Promise<boolean> => {
    if (!supabase || !session?.user) return false;
    const record = await fetchActiveAdminRecord(session.user.id);
    setAdminRecord(record);
    return Boolean(record);
  }, [session?.user]);

  const clearError = useCallback(() => setAuthError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      adminRecord,
      isAdmin: Boolean(session?.user && adminRecord?.is_active),
      isConfigured: isSupabaseConfigured,
      loading,
      authError,
      clearError,
      signIn,
      signOut,
      refreshAdminCheck,
    }),
    [session, adminRecord, loading, authError, clearError, signIn, signOut, refreshAdminCheck]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return ctx;
}
