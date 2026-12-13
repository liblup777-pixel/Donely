"use client";

import { clearHomeLogin, initialSession, prepareHomeLogin, standalone } from "./home-login";
import { syncPush, supportsPush, unsubscribe } from "./device";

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

    let changed = false;
    initialSession().then(next => {
      if (!active || changed) return;
      setSession(next);
      setReady(true);
    }).catch(() => {
      if (!active) return;
      setReady(true);
    });

    const { data: subscription } = client.auth.onAuthStateChange(
      (event, next) => {
        if (!active || event === "INITIAL_SESSION") return;
        changed = true;
        setSession(next);
        setReady(true);
      }
    );

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session || standalone) return;
    let prepared = 0;
    const prepare = () => {
      if (!document.hidden && Date.now() - prepared >= 10 * 60 * 1000) {
        prepared = Date.now();
        void prepareHomeLogin(session).then(ok => { if (!ok) prepared = 0; });
      }
    };
    prepare();
    const timer = window.setInterval(prepare, 60 * 1000);
    document.addEventListener("visibilitychange", prepare);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", prepare);
    };
  }, [session?.access_token]);

  useEffect(() => {
    if (!session?.user.id || navigator.doNotTrack === "1" || !supabase) return;
    const client = supabase;
    let last = 0;
    const pulse = () => {
      if (document.hidden || Date.now()-last < 40000) return;
      last = Date.now();
      void client.rpc("account_pulse").then(()=>undefined,()=>undefined);
    };
    pulse();
    const timer = window.setInterval(pulse, 60000);
    document.addEventListener("visibilitychange", pulse);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", pulse);
    };
  },[session?.user.id]);

  useEffect(() => {
    if (!session?.user.id || !supportsPush || Notification.permission !== "granted") return;
    let active=true;
    const sync=()=>{if(active)void syncPush().catch(()=>{});};
    void navigator.serviceWorker.ready.then(sync).catch(()=>{});
    window.addEventListener("online",sync);
    return ()=>{active=false;window.removeEventListener("online",sync);};
  },[session?.user.id]);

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
    await clearHomeLogin();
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
