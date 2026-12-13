import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { bootstrapAdmin, getMyProfile, updateMySettings, type Profile } from "@/data/profile";

interface AuthContextValue {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
  patchProfile: (patch: Partial<Profile>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function ensureProfileRow(session: Session): Promise<void> {
  const meta = (session.user.user_metadata ?? {}) as { full_name?: string };
  await supabase.from("profiles").upsert(
    {
      id: session.user.id,
      email: session.user.email ?? null,
      full_name: meta.full_name ?? null,
    },
    { onConflict: "id" },
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const bootstrapped = useRef(false);

  const load = useCallback(async (nextSession: Session | null) => {
    if (!nextSession) {
      setProfile(null);
      setLoading(false);
      return;
    }
    try {
      let next: Profile | null = null;
      try {
        next = await getMyProfile();
      } catch {
        await ensureProfileRow(nextSession);
        next = await getMyProfile();
      }
      if (!bootstrapped.current) {
        bootstrapped.current = true;
        try {
          const promoted = await bootstrapAdmin();
          if (promoted) next = await getMyProfile();
        } catch {
          // bootstrap is optional; ignore failures for non-admins
        }
      }
      setProfile(next);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat profil");
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      void load(data.session);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      void load(nextSession);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [load]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.reduceMotion = profile?.reduce_motion ? "true" : "false";
  }, [profile?.reduce_motion]);

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    await load(data.session);
  }, [load]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setSession(null);
  }, []);

  const patchProfile = useCallback((patch: Partial<Profile>) => {
    setProfile((current) => (current ? { ...current, ...patch } : current));
  }, []);

  useEffect(() => {
    if (!profile) return;
    const stamp = new Date().toISOString();
    const last = profile.last_sign_in_at ? new Date(profile.last_sign_in_at).getTime() : 0;
    if (Date.now() - last > 60_000) {
      updateMySettings({ last_sign_in_at: stamp }).catch(() => undefined);
    }
  }, [profile]);

  const value = useMemo<AuthContextValue>(
    () => ({ session, profile, loading, error, refresh, signOut, patchProfile }),
    [session, profile, loading, error, refresh, signOut, patchProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
