import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { FamilySession, UserRole } from './database.types';
import { isSupabaseConfigured, supabase } from './supabase';
import type { Language } from '../i18n';

const SESSION_KEY = 'kith_session';
const LOCAL_FAMILIES_KEY = 'kith_local_families';

interface LocalFamilyRecord {
  familyId: string;
  familyName: string;
  joinCode: string;
}

interface AuthFamilyContextValue {
  session: FamilySession | null;
  loading: boolean;
  error: string | null;
  clearError: () => void;
  createFamily: (params: {
    familyName: string;
    displayName: string;
    role: UserRole;
    lang: Language;
  }) => Promise<boolean>;
  joinFamily: (params: {
    joinCode: string;
    displayName: string;
    role: UserRole;
    lang: Language;
  }) => Promise<boolean>;
  sendMagicLink: (email: string) => Promise<boolean>;
  linkEmailToAccount: (email: string) => Promise<boolean>;
  signOut: () => Promise<void>;
}

const AuthFamilyContext = createContext<AuthFamilyContextValue | null>(null);

function generateCode8(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < 8; i += 1) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

function normalizeJoinCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function readLocalFamilies(): Record<string, LocalFamilyRecord> {
  try {
    const raw = localStorage.getItem(LOCAL_FAMILIES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LocalFamilyRecord>) : {};
  } catch {
    return {};
  }
}

function writeLocalFamilies(map: Record<string, LocalFamilyRecord>): void {
  localStorage.setItem(LOCAL_FAMILIES_KEY, JSON.stringify(map));
}

function saveLocalSession(session: FamilySession | null): void {
  if (!session) {
    localStorage.removeItem(SESSION_KEY);
    return;
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function readLocalSession(): FamilySession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as FamilySession) : null;
  } catch {
    return null;
  }
}

export function AuthFamilyProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<FamilySession | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const hydrateFromSupabase = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    try {
      const { data: authData } = await supabase.auth.getUser();
      const user = authData.user;
      if (!user) {
        setSession(null);
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('id, family_id, display_name, role')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile) {
        setSession(null);
        return;
      }

      const { data: family } = await supabase
        .from('families')
        .select('id, join_code, name')
        .eq('id', profile.family_id)
        .maybeSingle();

      if (family) {
        setSession({
          userId: user.id,
          familyId: family.id,
          familyName: family.name,
          joinCode: family.join_code,
          displayName: profile.display_name,
          role: profile.role,
          email: user.email ?? null,
          mode: 'supabase',
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to restore session');
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function init() {
      if (!isSupabaseConfigured || !supabase) {
        if (active) {
          setSession(readLocalSession());
          setLoading(false);
        }
        return;
      }

      await hydrateFromSupabase();
      if (active) setLoading(false);
    }

    void init();

    const sub = supabase?.auth.onAuthStateChange(() => {
      void hydrateFromSupabase();
    });

    return () => {
      active = false;
      sub?.data.subscription.unsubscribe();
    };
  }, [hydrateFromSupabase]);

  const ensureSupabaseUser = useCallback(async (): Promise<{
    userId: string;
    email: string | null;
  }> => {
    if (!supabase) throw new Error('Supabase not configured');
    const { data: current } = await supabase.auth.getUser();
    if (current.user) {
      return { userId: current.user.id, email: current.user.email ?? null };
    }

    const { data, error: signErr } = await supabase.auth.signInAnonymously();
    if (signErr || !data.user) {
      throw new Error(
        signErr?.message ?? 'Enable Anonymous Sign-Ins in Supabase Auth settings',
      );
    }
    return { userId: data.user.id, email: data.user.email ?? null };
  }, []);

  const createFamily = useCallback(
    async ({
      familyName,
      displayName,
      role,
      lang,
    }: {
      familyName: string;
      displayName: string;
      role: UserRole;
      lang: Language;
    }): Promise<boolean> => {
      setError(null);
      setLoading(true);
      try {
        if (isSupabaseConfigured && supabase) {
          const user = await ensureSupabaseUser();
          const { data, error: rpcErr } = await supabase.rpc('create_family_and_profile', {
            p_family_name: familyName.trim(),
            p_display_name: displayName.trim(),
            p_role: role,
            p_lang: lang,
          });
          if (rpcErr || !data || data.length === 0) {
            throw new Error(rpcErr?.message ?? 'Failed to create family');
          }
          const created = data[0];
          setSession({
            userId: user.userId,
            familyId: created.family_id,
            familyName: created.family_name,
            joinCode: created.join_code,
            displayName: displayName.trim(),
            role,
            email: user.email,
            mode: 'supabase',
          });
          return true;
        }

        const joinCode = generateCode8();
        const familyId = `fam_${joinCode}`;
        const families = readLocalFamilies();
        families[joinCode] = { familyId, familyName: familyName.trim(), joinCode };
        writeLocalFamilies(families);

        const nextSession: FamilySession = {
          userId: `local_${role}_${crypto.randomUUID().slice(0, 8)}`,
          familyId,
          familyName: familyName.trim(),
          joinCode,
          displayName: displayName.trim(),
          role,
          email: null,
          mode: 'local',
        };
        saveLocalSession(nextSession);
        setSession(nextSession);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to create family');
        return false;
      } finally {
        setLoading(false);
      }
    },
    [ensureSupabaseUser],
  );

  const joinFamily = useCallback(
    async ({
      joinCode,
      displayName,
      role,
      lang,
    }: {
      joinCode: string;
      displayName: string;
      role: UserRole;
      lang: Language;
    }): Promise<boolean> => {
      setError(null);
      setLoading(true);
      const normalized = normalizeJoinCode(joinCode);
      try {
        if (isSupabaseConfigured && supabase) {
          const user = await ensureSupabaseUser();
          const { data, error: rpcErr } = await supabase.rpc('join_family_by_code', {
            p_join_code: normalized,
            p_display_name: displayName.trim(),
            p_role: role,
            p_lang: lang,
          });
          if (rpcErr || !data || data.length === 0) {
            throw new Error(rpcErr?.message ?? 'Invalid family code');
          }
          const joined = data[0];
          setSession({
            userId: user.userId,
            familyId: joined.family_id,
            familyName: joined.family_name,
            joinCode: joined.join_code,
            displayName: displayName.trim(),
            role,
            email: user.email,
            mode: 'supabase',
          });
          return true;
        }

        const families = readLocalFamilies();
        let record = families[normalized];
        if (!record) {
          record = {
            familyId: `fam_${normalized}`,
            familyName: `${displayName.trim()} Family`,
            joinCode: normalized,
          };
          families[normalized] = record;
          writeLocalFamilies(families);
        }

        const nextSession: FamilySession = {
          userId: `local_${role}_${crypto.randomUUID().slice(0, 8)}`,
          familyId: record.familyId,
          familyName: record.familyName,
          joinCode: record.joinCode,
          displayName: displayName.trim(),
          role,
          email: null,
          mode: 'local',
        };
        saveLocalSession(nextSession);
        setSession(nextSession);
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to join family');
        return false;
      } finally {
        setLoading(false);
      }
    },
    [ensureSupabaseUser],
  );

  const sendMagicLink = useCallback(async (email: string): Promise<boolean> => {
    setError(null);
    if (!isSupabaseConfigured || !supabase) {
      setError('Email recovery requires Supabase (.env.local).');
      return false;
    }
    const { error: otpErr } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    if (otpErr) {
      setError(otpErr.message);
      return false;
    }
    return true;
  }, []);

  const linkEmailToAccount = useCallback(
    async (email: string): Promise<boolean> => {
      setError(null);
      const trimmed = email.trim();
      if (!isSupabaseConfigured || !supabase) {
        if (session) {
          const updated = { ...session, email: trimmed };
          saveLocalSession(updated);
          setSession(updated);
        }
        return true;
      }
      const { error: updateErr } = await supabase.auth.updateUser({
        email: trimmed,
      });
      if (updateErr) {
        setError(updateErr.message);
        return false;
      }
      return true;
    },
    [session],
  );

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    saveLocalSession(null);
    setSession(null);
    setError(null);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return createElement(
    AuthFamilyContext.Provider,
    {
      value: {
        session,
        loading,
        error,
        clearError,
        createFamily,
        joinFamily,
        sendMagicLink,
        linkEmailToAccount,
        signOut,
      },
    },
    children,
  );
}

export function useAuthFamily(): AuthFamilyContextValue {
  const ctx = useContext(AuthFamilyContext);
  if (!ctx) {
    throw new Error('useAuthFamily must be used within AuthFamilyProvider');
  }
  return ctx;
}
