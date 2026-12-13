"use client";

import { unsubscribe } from "./device";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Session, User } from "@supabase/supabase-js";

import { isSupabaseConfigured, supabase } from "@/lib/supabase";

interface AuthValue {
  ready: boolean;
  configured: boolean;
  session: Session | null;
  user: User | null;
  email: string | null;
  signInWithEmail: (
    email: string
  ) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!isSupabaseConfigured);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let active = true;

    client.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setReady(true);
    });

    const { data: subscription } = client.auth.onAuthStateChange(
      (_event, next) => {
        setSession(next);
        setReady(true);
      }
    );

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const signInWithEmail = useCallback(async (email: string) => {
    if (!supabase) {
      return { ok: false, error: "База ещё не подключена." };
    }
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: true,
        emailRedirectTo: `${window.location.origin}/`,
      },
    });
    if (!error) return { ok: true };

    const message = error.message.toLowerCase();
    if (error.code === "email_address_not_authorized" || message.includes("email address not authorized")) {
      return { ok: false, error: "Почтовый сервис пока не разрешает отправку на этот адрес." };
    }
    if (error.code === "over_email_send_rate_limit") {
      return { ok: false, error: "Лимит отправки писем исчерпан. Попробуйте позже." };
    }
    if (message.includes("rate limit") || message.includes("too many")) {
      return {
        ok: false,
        error: "Слишком много попыток. Подождите минуту и попробуйте снова.",
      };
    }
    if (message.includes("redirect")) {
      return {
        ok: false,
        error:
          "Ссылка входа ещё не настроена в Supabase. Добавьте адрес сайта в Auth → URL Configuration.",
      };
    }
    if (message.includes("invalid email")) {
      return { ok: false, error: "Похоже, в адресе ошибка." };
    }
    return { ok: false, error: error.message };
  }, []);

  const signOut = useCallback(async () => {
    await unsubscribe().catch(() => {});
    await supabase?.auth.signOut();
  }, []);

  const value = useMemo<AuthValue>(
    () => ({
      ready,
      configured: isSupabaseConfigured,
      session,
      user: session?.user ?? null,
      email: session?.user?.email ?? null,
      signInWithEmail,
      signOut,
    }),
    [ready, session, signInWithEmail, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return context;
}
