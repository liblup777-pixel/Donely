"use client";

import { signupName } from "./signup-name";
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
    email: string, name?: string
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

  const accountId = session?.user.id;
  useEffect(() => {
    if (!accountId || !supabase) return;
    const db = supabase;
    let synced = "";
    const syncZone = async () => {
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (!zone || zone === synced || document.hidden) return;
      const { error } = await db.rpc("remember_booking_zone", {zone_name: zone});
      if (!error) synced = zone;
    };
    void syncZone();
    document.addEventListener("visibilitychange", syncZone);
    window.addEventListener("online", syncZone);
    return () => {
      document.removeEventListener("visibilitychange", syncZone);
      window.removeEventListener("online", syncZone);
    };
  },[accountId]);

  const name = signupName(session?.user.user_metadata?.donely_signup_name);
  const confirmed = !!session?.user.email_confirmed_at;
  useEffect(() => {
    if (!accountId || !name || !confirmed || !supabase) return;
    // The confirmation link may open on a different device. Never overwrite edits.
    const profiles = ["performer", "client"].map(role => ({
      slug: accountId + "-" + role, owner_id: accountId, role, name, city: "",
    }));
    void supabase.from("profiles").upsert(profiles, {
      onConflict: "slug", ignoreDuplicates: true,
    }).then(({ error }) => {
      if (error) console.warn("Could not initialize profiles", error.code);
    });
  }, [accountId, name, confirmed]);

  const signInWithEmail = useCallback(async (email: string, rawName?: string) => {
    if (!supabase) {
      return { ok: false, error: "База ещё не подключена." };
    }
    const registration = rawName !== undefined;
    const displayName = signupName(rawName);
    if (registration && !displayName) return { ok: false, error: "Введите имя." };
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: registration,
        ...(registration ? { data: { donely_signup_name: displayName } } : {}),
        emailRedirectTo: `${window.location.origin}/`,
      },
    });
    if (!error) return { ok: true };

    const message = error.message.toLowerCase();
    if (!registration && (error.code === "otp_disabled" || message.includes("signups not allowed"))) {
      return { ok: false, error: "Проверьте почту или выберите «Зарегистрироваться», если вы здесь впервые." };
    }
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
