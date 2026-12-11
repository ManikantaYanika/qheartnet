import type { Session, User } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { clearApiCache } from "./useApi";
import { authConfigured, supabase } from "./supabase";

type AuthState = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

function friendly(message: string) {
  if (/invalid login credentials/i.test(message)) return "Email or password is incorrect.";
  if (/email not confirmed/i.test(message)) return "Please confirm your email first. Check your inbox for the confirmation link.";
  if (/already registered/i.test(message)) return "An account with this email already exists. Sign in instead.";
  if (/password should be at least/i.test(message)) return "Password must be at least 8 characters.";
  if (/rate limit/i.test(message)) return "Too many attempts. Please wait a minute and try again.";
  return message;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(authConfigured);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const value: AuthState = {
    user: session?.user ?? null,
    session,
    loading,
    configured: authConfigured,
    async signIn(email, password) {
      if (!supabase) throw new Error("Sign-in is not configured for this deployment.");
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(friendly(error.message));
    },
    async signUp(email, password, fullName) {
      if (!supabase) throw new Error("Sign-up is not configured for this deployment.");
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName }, emailRedirectTo: `${window.location.origin}/app` },
      });
      if (error) throw new Error(friendly(error.message));
      return { needsConfirmation: !data.session };
    },
    async signOut() {
      await supabase?.auth.signOut();
      setSession(null);
      clearApiCache();
    },
    async resetPassword(email) {
      if (!supabase) throw new Error("Password reset is not configured for this deployment.");
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
      if (error) throw new Error(friendly(error.message));
    },
    async updatePassword(password) {
      if (!supabase) throw new Error("Password reset is not configured for this deployment.");
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw new Error(friendly(error.message));
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

export function displayName(user: User | null) {
  const name = (user?.user_metadata?.full_name as string | undefined)?.trim();
  return name || user?.email?.split("@")[0] || "Researcher";
}
