"use client";

import { BrandLogo } from "@/components/ui/brand";
import { useEffect, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import {
  Bell,
  CalendarDays,
  Check,
  ImagePlus,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Star,
  UserPlus,
  X,
} from "lucide-react";

import { AccountMetrics } from "@/components/account-metrics";
import { AuthModal } from "@/components/auth-modal";
import { ListingForm } from "@/components/listing-form";
import { useAuth } from "@/lib/auth";
import { regions } from "@/lib/locations";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

export type AccountRole = "performer" | "client";

interface AccountScreenProps {
  role: AccountRole;
  onRoleChange: (role: AccountRole) => void;
  onSearch: () => void;
  onOpenNotifications?: () => void;
}

const schedule = [
  { day: "Понедельник — пятница", time: "09:00–18:00 · перерыв 13:00–14:00", on: true },
  { day: "Суббота", time: "10:00–15:00", on: true },
  { day: "Воскресенье", time: "выходной", on: false },
];

const priceList = [
  { name: "Сантехнические работы", price: "от €25" },
  { name: "Замена смесителя", price: "€35" },
  { name: "Установка унитаза", price: "€70" },
  { name: "Диагностика и консультация", price: "бесплатно" },
];

const favourites = [
  { initials: "ИП", name: "Иван Петров", service: "Сантехник", rating: "4.9" },
  { initials: "АЛ", name: "Анна Лебедева", service: "Клининг", rating: "5.0" },
  { initials: "ЕМ", name: "Елена Морозова", service: "Маникюр", rating: "4.9" },
  { initials: "АК", name: "Алексей Ким", service: "Электрик", rating: "4.7" },
];

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-6">
      <div className="mb-2.5 flex items-baseline justify-between gap-3">
        <h2 className="text-base font-bold tracking-tight">{title}</h2>
        {action && (
          <button type="button" className="text-xs font-semibold text-[#1f4d36]">
            {action}
          </button>
        )}
      </div>
      {children}
    </section>
  );
}


interface Profile {
  name: string;
  headline: string;
  city: string;
  about: string;
  phone: string;
  photos: string[];
  registeredAt: string;
}

function blankProfile(): Profile {
  return {
    name: "",
    headline: "",
    city: "limassol",
    about: "",
    phone: "",
    photos: [],
    registeredAt: "",
  };
}

function profilesForUser(user: {
  created_at?: string;
} | null): Record<AccountRole, Profile> {
  const registeredAt = (user?.created_at ?? "").slice(0, 10);
  return {
    performer: { ...blankProfile(), registeredAt },
    client: { ...blankProfile(), registeredAt },
  };
}

const MONTHS_GENITIVE = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];

function registrationLabel(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const years =
    now.getFullYear() -
    date.getFullYear() -
    (now.getMonth() < date.getMonth() ||
    (now.getMonth() === date.getMonth() && now.getDate() < date.getDate())
      ? 1
      : 0);
  const months = Math.max(0, Math.round((now.getTime() - date.getTime()) / 2629800000));
  const duration =
    years >= 1
      ? plural(years, "год", "года", "лет")
      : plural(months, "месяц", "месяца", "месяцев");
  return `с ${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]} ${date.getFullYear()} · ${duration} на Donely`;
}

function plural(value: number, one: string, few: string, many: string) {
  const mod10 = value % 10;
  const mod100 = value % 100;
  if (mod10 === 1 && mod100 !== 11) return `${value} ${one}`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20))
    return `${value} ${few}`;
  return `${value} ${many}`;
}

function cityLabel(value: string) {
  for (const region of regions) {
    const city = region.cities.find((item) => item.value === value);
    if (city) return city.label;
  }
  return value;
}

function initialsOf(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function ProfileCard({
  role,
  profile,
  onSave,
}: {
  role: AccountRole;
  profile: Profile;
  onSave: (next: Profile) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Profile>(profile);

  const startEditing = () => {
    setDraft(profile);
    setEditing(true);
  };

  const save = () => {
    onSave({ ...draft, name: draft.name.trim() || profile.name });
    setEditing(false);
  };

  const addPhotos = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []).slice(
      0,
      Math.max(0, 4 - draft.photos.length)
    );
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setDraft((prev) => ({
            ...prev,
            photos: [...prev.photos, reader.result as string].slice(0, 4),
          }));
        }
      };
      reader.readAsDataURL(file);
    });
    event.target.value = "";
  };

  if (editing) {
    return (
      <section className="mt-4 rounded-2xl border border-[#eae8e3] bg-white p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold tracking-tight">
            {role === "performer" ? "Профиль исполнителя" : "Профиль заказчика"}
          </h2>
          <button
            type="button"
            onClick={() => setEditing(false)}
            aria-label="Отменить редактирование"
            className="grid h-8 w-8 place-items-center rounded-full border border-[#e6e4df] bg-white text-[#77746d]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-[11.5px] font-semibold text-[#55524c]">
              Имя
            </span>
            <input
              value={draft.name}
              onChange={(event) =>
                setDraft((prev) => ({ ...prev, name: event.target.value }))
              }
              className="h-10 w-full rounded-xl border border-[#dcd9d3] bg-white px-3 text-[13px] outline-none focus:border-[#9fbfae]"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11.5px] font-semibold text-[#55524c]">
              {role === "performer" ? "Специализация" : "Кто вы"}
            </span>
            <input
              value={draft.headline}
              onChange={(event) =>
                setDraft((prev) => ({ ...prev, headline: event.target.value }))
              }
              className="h-10 w-full rounded-xl border border-[#dcd9d3] bg-white px-3 text-[13px] outline-none focus:border-[#9fbfae]"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11.5px] font-semibold text-[#55524c]">
              Город
            </span>
            <select
              value={draft.city}
              onChange={(event) =>
                setDraft((prev) => ({ ...prev, city: event.target.value }))
              }
              className="h-10 w-full rounded-xl border border-[#dcd9d3] bg-white px-3 text-[13px] outline-none focus:border-[#9fbfae]"
            >
              {regions.map((region) => (
                <optgroup key={region.id} label={region.label}>
                  {region.cities.map((city) => (
                    <option key={city.value} value={city.value}>
                      {city.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[11.5px] font-semibold text-[#55524c]">
              Телефон
            </span>
            <input
              value={draft.phone}
              onChange={(event) =>
                setDraft((prev) => ({ ...prev, phone: event.target.value }))
              }
              className="h-10 w-full rounded-xl border border-[#dcd9d3] bg-white px-3 text-[13px] outline-none focus:border-[#9fbfae]"
            />
          </label>
        </div>

        <label className="mt-3 block">
          <span className="mb-1 block text-[11.5px] font-semibold text-[#55524c]">
            О себе
          </span>
          <textarea
            value={draft.about}
            onChange={(event) =>
              setDraft((prev) => ({ ...prev, about: event.target.value }))
            }
            rows={3}
            className="w-full resize-y rounded-xl border border-[#dcd9d3] bg-white px-3 py-2 text-[13px] leading-relaxed outline-none focus:border-[#9fbfae]"
          />
        </label>

        <div className="mt-3">
          <div className="mb-1.5 flex items-center justify-between text-[11.5px] font-semibold text-[#55524c]">
            <span>Фотографии</span>
            <span className="font-normal text-[#8a877f]">
              {draft.photos.length}/4
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {draft.photos.map((src, index) => (
              <div
                key={`${index}-${src.slice(0, 24)}`}
                className="relative h-16 w-16 overflow-hidden rounded-xl border border-[#e6e4df]"
              >
                <img
                  src={src}
                  alt={`Фото ${index + 1}`}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      photos: prev.photos.filter((_, i) => i !== index),
                    }))
                  }
                  aria-label="Удалить фото"
                  className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-black/55 text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
            {draft.photos.length < 4 && (
              <label className="flex h-16 w-16 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border border-dashed border-[#c9c6bf] bg-[#f7f6f2] text-[#77746d] hover:border-[#1f4d36]/40">
                <ImagePlus className="h-4 w-4" />
                <span className="text-[9px] font-semibold">Добавить</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={addPhotos}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="h-10 rounded-xl border border-[#dcd9d3] bg-white px-4 text-[12.5px] font-semibold"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={save}
            className="h-10 flex-1 rounded-xl bg-[#1f4d36] px-4 text-[13px] font-semibold text-white"
          >
            Сохранить
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="mt-4 rounded-2xl border border-[#eae8e3] bg-white p-3.5">
      <div className="flex items-start gap-3">
        <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl bg-[#e6efe9] text-[13px] font-bold text-[#1f4d36]">
          {profile.photos[0] ? (
            <img
              src={profile.photos[0]}
              alt={profile.name}
              className="h-full w-full object-cover"
            />
          ) : (
            initialsOf(profile.name) || "—"
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2
                className={cn(
                  "truncate text-[15px] font-bold tracking-tight",
                  !profile.name && "text-[#8a877f]"
                )}
              >
                {profile.name ||
                  (role === "performer" ? "Имя исполнителя" : "Ваше имя")}
              </h2>
              <div className="mt-0.5 line-clamp-2 text-[12px] text-[#77746d]">
                {profile.headline ||
                  (role === "performer"
                    ? "Укажите специализацию — так вас найдут"
                    : "Заполните профиль, чтобы исполнители знали, кому пишут")}
              </div>
            </div>
            <button
              type="button"
              onClick={startEditing}
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-[#cfe0d5] bg-[#e6efe9] px-2.5 text-[11.5px] font-bold text-[#1f4d36]"
            >
              <Pencil className="h-3 w-3" />
              Изменить
            </button>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[#77746d]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {cityLabel(profile.city)}
            </span>
            {profile.phone && (
              <span className="inline-flex items-center gap-1">
                <Phone className="h-3 w-3" />
                {profile.phone}
              </span>
            )}
            {profile.registeredAt && (
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="h-3 w-3" />
                {registrationLabel(profile.registeredAt)}
              </span>
            )}
          </div>
          {profile.about && (
            <p className="mt-1.5 line-clamp-2 text-[12px] leading-relaxed text-[#55524c]">
              {profile.about}
            </p>
          )}
          {profile.photos.length > 1 && (
            <div className="mt-2 flex gap-1.5">
              {profile.photos.slice(1, 4).map((src, index) => (
                <span
                  key={index}
                  className="h-10 w-10 overflow-hidden rounded-lg border border-[#e6e4df]"
                >
                  <img
                    src={src}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function AccountScreen({
  role,
  onRoleChange,
  onSearch,
  onOpenNotifications,
}: AccountScreenProps) {
  const [toggles, setToggles] = useState<boolean[]>(schedule.map((item) => item.on));
  const [showForm, setShowForm] = useState(false);
  const { email, signOut, ready, user } = useAuth();
  const userId = user?.id ?? null;
  const [profiles, setProfiles] = useState<Record<AccountRole, Profile>>(
    profilesForUser(null)
  );
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [profileError, setProfileError] = useState<string | null>(null);
  const isPerformer = role === "performer";

  useEffect(() => {
    if (!userId || !supabase) {
      setProfiles(profilesForUser(null));
      return;
    }
    const client = supabase;
    let active = true;
    const registeredAt = (user?.created_at ?? new Date().toISOString()).slice(
      0,
      10
    );

    (async () => {
      const { data } = await client
        .from("profiles")
        .select("*")
        .eq("owner_id", userId);
      if (!active) return;

      const next = profilesForUser(user);
      for (const row of data ?? []) {
        if (row.role !== "performer" && row.role !== "client") continue;
        next[row.role as AccountRole] = {
          name: row.name ?? "",
          headline: row.headline ?? "",
          city: row.city || "limassol",
          about: row.about ?? "",
          phone: row.phone ?? "",
          photos: Array.isArray(row.photos) ? row.photos : [],
          registeredAt: (row.registered_at ?? registeredAt).slice(0, 10),
        };
      }
      setProfiles(next);
    })();

    return () => {
      active = false;
    };
  }, [userId, user]);

  const saveProfile = async (targetRole: AccountRole, next: Profile) => {
    setProfiles((prev) => ({ ...prev, [targetRole]: next }));
    if (!userId || !supabase) return;

    const registeredAt =
      next.registeredAt || new Date().toISOString().slice(0, 10);
    const { error } = await supabase.from("profiles").upsert(
      {
        slug: `${userId}-${targetRole}`,
        owner_id: userId,
        role: targetRole,
        name: next.name,
        headline: next.headline,
        city: next.city,
        about: next.about,
        phone: next.phone,
        photos: next.photos,
        registered_at: registeredAt,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "slug" }
    );
    if (error) {
      console.error("profile save failed", error);
      setProfileError(error.message);
    } else {
      setProfileError(null);
    }
  };

  if (showForm) {
    return <ListingForm onClose={() => setShowForm(false)} />;
  }

  return (
    <div className="min-h-screen bg-[#f2f2ef] pb-28 text-[#171717]">
      <div className="mx-auto w-full max-w-xl px-4 pt-3.5 md:max-w-3xl lg:max-w-4xl">
        <header className="flex items-center justify-between gap-3">
          <BrandLogo />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Уведомления"
              className="relative flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[#e6e4df] bg-white"
            >
              <Bell className="h-[18px] w-[18px]" />
              <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-rose-600 ring-2 ring-white" />
            </button>
            <div className="flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[#e0bba7] bg-[#e9c9b6] text-xs font-bold text-[#6b3f2a]">
              {(profiles[role].name || email || "?").slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[32px] font-bold leading-none tracking-[-0.045em] sm:text-4xl">
              {isPerformer ? "Кабинет исполнителя" : "Кабинет клиента"}
            </h1>
            <p className="mt-2 text-[13.5px] text-[#77746d]">
              {isPerformer
                ? "Управляйте записями, ценами и подпиской"
                : "Бронирования, диалоги и избранные мастера"}
            </p>
          </div>
          <button
            type="button"
            onClick={isPerformer ? () => setShowForm(true) : onSearch}
            className={cn(
              "inline-flex h-[42px] items-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold",
              isPerformer
                ? "bg-[#1f4d36] text-white shadow-[0_8px_18px_-10px_rgba(31,77,54,0.8)]"
                : "border border-[#dcd9d3] bg-white text-[#171717]"
            )}
          >
            {isPerformer ? <Plus className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {isPerformer ? "Новая запись" : "Найти мастера"}
          </button>
        </div>

        <div className="mt-4 inline-flex gap-1 rounded-xl bg-[#e9e8e4] p-1">
          {(
            [
              ["performer", "Я исполнитель"],
              ["client", "Я заказчик"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => onRoleChange(value)}
              className={cn(
                "h-8 rounded-[9px] px-3.5 text-xs font-semibold",
                role === value
                  ? "bg-white text-[#171717] shadow-sm"
                  : "text-[#77746d]"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {profileError && (
          <p
            data-profile-error
            className="mt-2 rounded-xl bg-[#fdecea] px-3 py-2 text-[11.5px] text-[#b42318]"
          >
            Не удалось сохранить профиль: {profileError}
          </p>
        )}

        <ProfileCard
          key={role}
          role={role}
          profile={profiles[role]}
          onSave={(next) => void saveProfile(role, next)}
        />

        <section className="mt-4 rounded-2xl border border-[#eae8e3] bg-white p-3.5">
          {email ? (
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#e6efe9] text-[13px] font-bold text-[#1f4d36]">
                {email.slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13.5px] font-semibold">
                  {email}
                </div>
                <div className="mt-0.5 flex items-center gap-1 text-[11.5px] text-[#77746d]">
                  <Check className="h-3 w-3 text-[#1f4d36]" />
                  Аккаунт подтверждён
                </div>
              </div>
              <button
                type="button"
                onClick={() => signOut()}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-[#e6e4df] bg-white px-2.5 text-[11.5px] font-semibold text-[#77746d]"
              >
                <LogOut className="h-3 w-3" />
                Выйти
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f2f2ef] text-[#8a877f]">
                <Mail className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] font-semibold">
                  {ready ? "Войдите или зарегистрируйтесь" : "Проверяем вход…"}
                </div>
                <div className="mt-0.5 text-[11.5px] text-[#77746d]">
                  Заявки и переписка сохранятся на всех устройствах
                </div>
              </div>
              <div className="flex shrink-0 flex-col gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("login");
                    setAuthOpen(true);
                  }}
                  className="inline-flex h-8 items-center justify-center gap-1 rounded-full bg-[#1f4d36] px-3 text-[11.5px] font-bold text-white"
                >
                  <LogIn className="h-3 w-3" />
                  Войти
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signup");
                    setAuthOpen(true);
                  }}
                  className="inline-flex h-8 items-center justify-center rounded-full border border-[#cfe0d5] bg-[#e6efe9] px-3 text-[11.5px] font-bold text-[#1f4d36]"
                >
                  Регистрация
                </button>
              </div>
            </div>
          )}
        </section>

        <AccountMetrics role={role} />

        {isPerformer ? (
          <>
            <Section title="Окна записи" action="Настроить">
              <div className="overflow-hidden rounded-2xl border border-[#eae8e3] bg-white">
                {schedule.map((item, index) => (
                  <div
                    key={item.day}
                    className="flex items-center justify-between gap-3 border-b border-[#efede8] px-3.5 py-3 last:border-b-0"
                  >
                    <div>
                      <div className="text-[13.5px] font-semibold">{item.day}</div>
                      <div className="text-xs text-[#8a877f]">{item.time}</div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={toggles[index]}
                      aria-label={item.day}
                      onClick={() =>
                        setToggles((prev) =>
                          prev.map((on, i) => (i === index ? !on : on))
                        )
                      }
                      className={cn(
                        "relative h-[22px] w-[38px] shrink-0 rounded-full transition",
                        toggles[index] ? "bg-[#1f4d36]" : "bg-[#dcd9d3]"
                      )}
                    >
                      <span
                        className={cn(
                          "absolute top-[3px] h-4 w-4 rounded-full bg-white shadow transition",
                          toggles[index] ? "left-[19px]" : "left-[3px]"
                        )}
                      />
                    </button>
                  </div>
                ))}
              </div>
            </Section>

            <Section title="Прайс-лист" action="Редактировать">
              <div className="overflow-hidden rounded-2xl border border-[#eae8e3] bg-white">
                {priceList.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between gap-3 border-b border-[#efede8] px-3.5 py-3 text-[13.5px] last:border-b-0"
                  >
                    <span>{item.name}</span>
                    <b className="font-semibold">{item.price}</b>
                  </div>
                ))}
              </div>
            </Section>

            <Section title="Подписка">
              <div className="rounded-2xl border border-[#eae8e3] bg-white p-4">
                <div className="flex items-center justify-between gap-2.5">
                  <span className="rounded-full bg-[#e6efe9] px-2.5 py-1 text-[11.5px] font-bold text-[#1f4d36]">
                    Business
                  </span>
                  <span className="text-[15px] font-bold">€29 / мес</span>
                </div>
                <p className="mt-2 text-[12.5px] text-[#77746d]">
                  Безлимитные окна записи, продвижение в поиске и полная статистика профиля.
                </p>
                <div className="mt-3 flex items-center justify-between gap-2.5 text-xs text-[#77746d]">
                  <span>Продление 12 января</span>
                  <button
                    type="button"
                    className="h-8 rounded-full border border-[#dcd9d3] bg-white px-3 text-xs font-semibold text-[#171717]"
                  >
                    Управлять тарифом
                  </button>
                </div>
              </div>
            </Section>
          </>
        ) : (
          <>
            <Section title="Активные бронирования" action="Все">
              {[
                {
                  initials: "ИП",
                  name: "Иван Петров",
                  status: "Подтверждено",
                  sub: "Сантехник · завтра, 10:00 · Хамовники, ул. Льва Толстого, 12",
                  ok: true,
                },
                {
                  initials: "ЕМ",
                  name: "Елена Морозова",
                  status: "Ожидает подтверждения",
                  sub: "Мастер маникюра · 9 декабря, 18:30 · выезд к вам",
                  ok: false,
                },
              ].map((booking) => (
                <article
                  key={booking.name}
                  className="mb-2.5 flex gap-3 rounded-2xl border border-[#eae8e3] bg-white p-3.5"
                >
                  <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-[#f5f5f4] text-xs font-bold text-[#6b6861]">
                    {booking.initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                      {booking.name}
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                          booking.ok
                            ? "bg-[#e6f0e9] text-[#1f5138]"
                            : "bg-[#fdf0dd] text-[#8a5a12]"
                        )}
                      >
                        {booking.status}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-[#77746d]">{booking.sub}</div>
                    <div className="mt-2 flex gap-1.5">
                      <button
                        type="button"
                        className="h-7 rounded-lg bg-[#1f4d36] px-2.5 text-[11.5px] font-semibold text-white"
                      >
                        Чат
                      </button>
                      <button
                        type="button"
                        className="h-7 rounded-lg border border-[#dcd9d3] bg-white px-2.5 text-[11.5px] font-semibold"
                      >
                        Отменить
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </Section>

            <Section title="Прошедшие" action="Все">
              <div className="overflow-hidden rounded-2xl border border-[#eae8e3] bg-white">
                {[
                  ["Генеральная уборка", "Анна Лебедева · 28 ноября"],
                  ["Репетитор по английскому", "Мария Соколова · 21 ноября"],
                ].map(([title, sub]) => (
                  <div
                    key={title}
                    className="flex items-center justify-between gap-3 border-b border-[#efede8] px-3.5 py-3 last:border-b-0"
                  >
                    <div>
                      <div className="text-[13.5px]">{title}</div>
                      <div className="text-xs text-[#8a877f]">{sub}</div>
                    </div>
                    <span className="rounded-full bg-[#efede8] px-2 py-0.5 text-[10.5px] font-semibold text-[#6b6861]">
                      Выполнено
                    </span>
                  </div>
                ))}
              </div>
            </Section>

            <Section title="Диалоги" action="Все">
              <div className="overflow-hidden rounded-2xl border border-[#eae8e3] bg-white">
                {[
                  ["ИП", "Иван Петров", "Буду в 10:00, подтверждаю. Инструмент свой.", "12:40", 2],
                  ["ЕМ", "Елена Морозова", "Могу приехать на 15 минут раньше.", "вчера", 0],
                ].map(([initials, name, last, time, unread]) => (
                  <div
                    key={String(name)}
                    className="flex items-center gap-2.5 border-b border-[#efede8] px-3.5 py-3 last:border-b-0"
                  >
                    <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-[#f5f5f4] text-[11px] font-bold text-[#6b6861]">
                      {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-semibold">{name}</div>
                      <div className="truncate text-xs text-[#8a877f]">{last}</div>
                    </div>
                    <div className="flex flex-col items-end gap-1 text-[10.5px] text-[#a3a099]">
                      <span>{time}</span>
                      {Number(unread) > 0 && (
                        <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#1f4d36] px-1 text-[10px] font-bold text-white">
                          {unread}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Section>

            <Section title="Избранные мастера" action="Все">
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {favourites.map((item) => (
                  <div
                    key={item.name}
                    className="w-[148px] shrink-0 rounded-[14px] border border-[#eae8e3] bg-white p-3"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f5f5f4] text-[11px] font-bold text-[#6b6861]">
                      {item.initials}
                    </div>
                    <div className="mt-2 text-[12.5px] font-semibold">{item.name}</div>
                    <div className="text-[11px] text-[#8a877f]">{item.service}</div>
                    <div className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-[#8a5a12]">
                      <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                      {item.rating}
                    </div>
                  </div>
                ))}
              </div>
            </Section>

            <Section title="Мои отзывы">
              {[
                {
                  initials: "ИП",
                  name: "Иван Петров",
                  date: "2 декабря",
                  text: "Быстро починил кран, всё объяснил. Приятно, когда мастер приезжает вовремя.",
                },
                {
                  initials: "АЛ",
                  name: "Анна Лебедева",
                  date: "29 ноября",
                  text: "Уборка после ремонта — идеально. Приехала со своей техникой, всё аккуратно.",
                },
              ].map((review) => (
                <article
                  key={review.name}
                  className="mb-2.5 rounded-2xl border border-[#eae8e3] bg-white p-3.5"
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2 text-[13px] font-semibold">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f5f5f4] text-[11px] text-[#6b6861]">
                        {review.initials}
                      </span>
                      {review.name}
                    </div>
                    <span className="text-[11px] text-[#8a877f]">{review.date}</span>
                  </div>
                  <div className="mt-1.5 text-[11px] tracking-wider text-amber-500">
                    ★★★★★
                  </div>
                  <p className="mt-1.5 text-[12.5px] text-[#55524c]">{review.text}</p>
                </article>
              ))}
            </Section>
          </>
        )}

        <div className="mt-6 flex items-center gap-2 text-xs text-[#8a877f]">
          <Check className="h-3.5 w-3.5" />
          Данные обновлены только что
        </div>
      </div>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        initialMode={authMode}
      />
    </div>
  );
}

export { AccountScreen };
