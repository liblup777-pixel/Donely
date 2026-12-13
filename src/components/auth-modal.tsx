"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, Mail, UserRound, X } from "lucide-react";

import { supabase } from "@/lib/supabase";
import { signupName } from "@/lib/signup-name";
import { useAuth } from "@/lib/auth";

const overlayMotion = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

const panelMotion = {
  hidden: { opacity: 0, scale: 0.94, y: 18 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      type: "spring" as const,
      stiffness: 420,
      damping: 34,
      mass: 0.9,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: 12,
    transition: { duration: 0.16, ease: "easeIn" as const },
  },
};

export function AuthModal({
  open,
  onClose,
  initialMode = "login",
}: {
  open: boolean;
  onClose: () => void;
  initialMode?: "login" | "signup";
}) {
  const { signInWithEmail, configured } = useAuth();
  const [name, setName] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const [providers, setProviders] = useState<("google" | "apple")[]>([]);
  useEffect(() => {
    if (!configured || !open) return;
    const controller = new AbortController();
    fetch(import.meta.env.VITE_SUPABASE_URL + "/auth/v1/settings", {
      headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY }, signal: controller.signal,
    }).then(res => res.json()).then(settings => {
      setProviders((["google", "apple"] as const).filter(key => settings.external?.[key] === true));
    }).catch(() => {});
    return () => controller.abort();
  }, [configured, open]);
  const requestId = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setName("");
    setMode(initialMode);
    setState("idle");
    setError(null);
    return () => { requestId.current++; };
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.classList.add("overflow-hidden");

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("overflow-hidden");

    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || state !== "idle") return;
    const timer = window.setTimeout(() => (mode === "signup" ? nameRef : inputRef).current?.focus(), 220);
    return () => window.clearTimeout(timer);
  }, [open, mode, state]);

  const submit = async () => {
    if (state === "sending") return;
    const displayName = signupName(name);
    if (mode === "signup" && !displayName) {
      setError("Введите имя.");
      nameRef.current?.focus();
      return;
    }
    const value = email.trim();
    if (!value || !inputRef.current?.validity.valid || !value.split("@")[1]?.includes(".")) {
      setError("Введите корректный e-mail.");
      return;
    }
    setError(null);
    setState("sending");
    const request = ++requestId.current;
    setEmail(value);
    const result = await signInWithEmail(value, mode === "signup" ? displayName : undefined).catch(() => ({
      ok: false, error: "Не удалось отправить письмо.",
    }));
    if (request !== requestId.current) return;
    if (result.ok) {
      setState("sent");
    } else {
      setState("idle");
      setError(result.error ?? "Не удалось отправить письмо.");
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[95] flex items-end justify-center sm:items-center">
          <motion.div
            className="absolute inset-0 bg-black/30 backdrop-blur-[3px]"
            variants={overlayMotion}
            initial="hidden"
            animate="visible"
            exit="hidden"
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={mode === "signup" ? "Регистрация" : "Вход в аккаунт"}
            className="relative w-full max-w-[400px] max-h-[90dvh] overflow-y-auto rounded-t-[28px] border border-white/70 bg-[#f9f9f7]/97 shadow-[0_28px_80px_rgba(0,0,0,0.25)] backdrop-blur-2xl sm:rounded-[26px]"
            variants={panelMotion}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <div className="flex items-center justify-between px-5 pb-1 pt-4">
              <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#8a877f]">
                {mode === "signup" ? "Регистрация" : "Вход"}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть"
                className="grid h-7 w-7 place-items-center rounded-full bg-black/[0.06] text-[#6b6861] transition active:scale-95"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {state === "sent" ? (
                <motion.div
                  key="sent"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="px-5 pb-6 pt-2"
                >
                  <div className="grid h-12 w-12 place-items-center rounded-full bg-[#e6efe9] text-[#1f4d36]">
                    <Check className="h-6 w-6" strokeWidth={2.4} />
                  </div>
                  <h3 className="mt-3 text-[19px] font-bold tracking-tight">
                    Проверьте почту
                  </h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#6b6861]">
                    <span className="block break-all font-semibold text-[#2b2925]">{email}</span>
                    {mode === "signup"
                      ? "Откройте ссылку в письме, чтобы подтвердить почту. Если аккаунт уже есть, вы войдёте в него."
                      : "Если аккаунт с этой почтой существует, вы получите ссылку для входа."}
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-4 h-11 w-full rounded-[14px] bg-[#1f4d36] text-[14px] font-semibold text-white transition active:scale-[0.99]"
                  >
                    Понятно
                  </button>
                  {mode === "login" && (
                    <button type="button" className="mt-2 w-full py-2 text-sm font-medium text-[#1f4d36]"
                      onClick={() => { setMode("signup"); setState("idle"); }}>
                      Нет аккаунта? Зарегистрироваться
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setState("idle")}
                    className="mt-2 h-10 w-full rounded-[14px] text-[13px] font-medium text-[#6b6861] transition hover:bg-black/[0.04]"
                  >
                    Отправить на другой адрес
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="form"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="px-5 pb-5 pt-2"
                >
                  <h3 className="text-[19px] font-bold tracking-tight">
                    {mode === "signup"
                      ? "Создать аккаунт"
                      : "Войти в аккаунт"}
                  </h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#6b6861]">
                    {mode === "signup"
                      ? "Укажите имя и почту. Имя будет видно в профиле и чатах. На почту пришлём ссылку для входа."
                      : "Введите почту существующего аккаунта. Пришлём ссылку для входа без пароля."}
                  </p>

                  {mode === "signup" && (
                    <label className="mt-4 flex h-12 items-center gap-2 rounded-[14px] border border-[#e2dfd8] bg-white px-3 focus-within:border-[#1f4d36]">
                      <UserRound className="h-4 w-4 shrink-0 text-[#8a877f]" />
                      <input
                        ref={nameRef}
                        required
                        maxLength={60}
                        disabled={state === "sending"}
                        autoComplete="name"
                        aria-label="Ваше имя"
                        placeholder="Ваше имя"
                        value={name}
                        onChange={event => setName(event.target.value)}
                        onKeyDown={event => {
                          if (event.key === "Enter" && !event.nativeEvent.isComposing) inputRef.current?.focus();
                        }}
                        className="min-w-0 w-full bg-transparent text-base outline-none placeholder:text-[#b9b6af]"
                      />
                    </label>
                  )}
                  <label className="mt-4 flex h-12 items-center gap-2 rounded-[14px] border border-[#e2dfd8] bg-white px-3 transition focus-within:border-[#1f4d36]">
                    <Mail className="h-4 w-4 shrink-0 text-[#8a877f]" />
                    <input
                      ref={inputRef}
                      disabled={state === "sending"}
                      type="email"
                      aria-label="Электронная почта"
                      required
                      inputMode="email"
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") submit();
                      }}
                      placeholder="you@example.com"
                      className="min-w-0 w-full bg-transparent text-base outline-none placeholder:text-[#b9b6af]"
                    />
                  </label>

                  {providers.map(provider => (
                    <button key={provider} type="button" className="mt-2 w-full rounded-xl border p-3 text-sm"
                      onClick={async () => {
                        const result = await supabase?.auth.signInWithOAuth({
                          provider, options: { redirectTo: window.location.origin + "/" },
                        });
                        if (!result || result.error) setError("Не удалось начать вход. Попробуйте ещё раз.");
                      }}>Войти через {provider === "google" ? "Google" : "Apple"}</button>
                  ))}
                  {error && (
                    <p role="alert" className="mt-2 text-[12.5px] leading-snug text-[#b42318]">
                      {error}
                    </p>
                  )}

                  <motion.button
                    type="button"
                    onClick={submit}
                    whileTap={{ scale: 0.985 }}
                    disabled={state === "sending"}
                    className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-[14px] bg-[#1f4d36] text-[14px] font-semibold text-white disabled:opacity-70"
                  >
                    {state === "sending" ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Отправляем…
                      </>
                    ) : (
                      mode === "signup" ? "Создать аккаунт" : "Получить ссылку"
                    )}
                  </motion.button>

                  <button
                    type="button"
                    disabled={state === "sending"}
                    onClick={() => {
                      setError(null);
                      setMode((prev) => (prev === "login" ? "signup" : "login"));
                    }}
                    className="mt-2.5 h-9 w-full rounded-[12px] text-[12.5px] font-medium text-[#1f4d36] transition hover:bg-black/[0.04]"
                  >
                    {mode === "login"
                      ? "Нет аккаунта? Зарегистрироваться"
                      : "Уже есть аккаунт? Войти"}
                  </button>

                  <p className="mt-1 text-center text-[11.5px] leading-relaxed text-[#8a877f]">
                    {configured
                      ? "Продолжая, вы соглашаетесь с правилами сервиса."
                      : "Демо-режим: данные хранятся локально."}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
