import { CurrencySelect, useCurrency } from "@/lib/currency";
import { signupName } from "@/lib/signup-name";
import { usePlan, planNames, planPrice, discountTerm } from "@/lib/plan";
"use client";
import { Verified, useVerification, VerificationForm } from "./verification";
import { standalone } from "@/lib/home-login";

import { AccountMetrics, type ListingMetrics } from "./account-metrics";
import { DeviceSettings } from "./device-settings";

import { BrandLogo } from "@/components/ui/brand";
import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";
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
  ShieldCheck,
  Store,
  Wrench,
  X,
} from "lucide-react";

import { AuthModal } from "@/components/auth-modal";
import { LanguageSelect } from "@/components/ui/language-select";
import { MyListings, type OwnedListing } from "@/components/my-listings";
import { ListingForm } from "@/components/listing-form";
import { useAuth } from "@/lib/auth";
import { findCity, locationLabel, regions } from "@/lib/locations";
import { supabase } from "@/lib/supabase";
import { SavedListings } from "./saved-listings";
import { notifyProfileUpdated, useProfileAvatar } from "@/lib/use-profile-avatar";
import { cn } from "@/lib/utils";

export type AccountRole = "performer" | "client";

interface AccountScreenProps {
  role: AccountRole;
  onRoleChange: (role: AccountRole) => void;
  onSearch: () => void;
  onOpenNotifications?: () => void;
  onOpenLegal?: (doc: "terms" | "privacy" | "cookies") => void;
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
  user_metadata?: Record<string, unknown>;
  created_at?: string;
} | null): Record<AccountRole, Profile> {
  const name = signupName(user?.user_metadata?.donely_signup_name);
  const registeredAt = (user?.created_at ?? "").slice(0, 10);
  return {
    performer: { ...blankProfile(), name, registeredAt },
    client: { ...blankProfile(), name, registeredAt },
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

function initialsOf(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function ProfileCard({
  verified,
  role,
  profile,
  onSave,
}: {
  role: AccountRole;
  verified:boolean;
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
          <div className="flex flex-col items-start justify-between gap-2 min-[480px]:flex-row">
            <div className="min-w-0 max-w-full">
              <h2
                className={cn(
                  "break-words text-[15px] font-bold tracking-tight",
                  !profile.name && "text-[#8a877f]"
                )}
              >
                {profile.name ||
                  (role === "performer" ? "Имя исполнителя" : "Ваше имя")} {verified && <Verified/>}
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
              {locationLabel(profile.city)}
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
  onOpenLegal,
}: AccountScreenProps) {
  useCurrency();
  const [linkExpired] = useState(() =>
    new URLSearchParams(window.location.hash.slice(1)).get("error_code") === "otp_expired"
  );
  const [showForm, setShowForm] = useState(false);
  const [postKind, setPostKind] = useState<"service" | "product" | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [myListings, setMyListings] = useState<OwnedListing[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [metrics, setMetrics] = useState<ListingMetrics | null>(null);
  const [statsTick, setStatsTick] = useState(0);
  const { email, signOut, ready, user } = useAuth();
  const { photo: avatarPhoto, initial: avatarInitial } = useProfileAvatar();
  const userId = user?.id ?? null;
  const access = usePlan();
  const premium = access.plan === "premium";
  const [developerId, setDeveloperId] = useState<string | null>(null);
  useEffect(() => {
    setDeveloperId(null);
    if (!userId || !supabase) return;
    let active = true;
    supabase.rpc("is_developer").then(({data}) => {
      if (active && data === true) setDeveloperId(userId);
    });
    return () => { active = false; };
  }, [userId]);
  const owned = myListings.filter(item => item.owner_id === userId);
  const listingsCount = owned.length;
  const myPhotosCount = owned.reduce((sum, item) => sum + (item.photos?.length ?? 0), 0);
  const totalViews = owned.reduce((sum, item) => sum + item.views, 0);
  const totalContacts = owned.reduce((sum, item) => sum + item.responses, 0);
  const refreshListings = () => setStatsTick(tick => tick + 1);
  const [profiles, setProfiles] = useState<Record<AccountRole, Profile>>(
    profilesForUser(null)
  );
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [profileError, setProfileError] = useState<string | null>(null);
  const verification = useVerification(userId);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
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
          city: findCity(row.city ?? "")?.value ?? (row.city || "limassol"),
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

  useEffect(() => {
    if (!userId || !supabase) {
      setMetrics(null);
      setMyListings([]);
      return;
    }
    setLoadState("loading");
    let active = true;
    (async () => {
      const [listingsRes, eventsRes] = await Promise.all([
        supabase
          .from("listings")
          .select("*")
          .eq("owner_id", userId)
          .order("created_at", { ascending: false }),
        supabase.rpc("my_listing_metrics", { zone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC" }),
      ]);
      if (!active) return;

      if (listingsRes.error) {
        setLoadState("error");
        return;
      }
      const report: ListingMetrics | null = eventsRes.error ? null : eventsRes.data;
      setMetrics(report);
      const totals = new Map(report?.totals.map(row => [row.listing_id, row]));
      const rows = listingsRes.data ?? [];
      setMyListings(rows.map(row => ({
        ...row,
        views: totals.get(row.id)?.views ?? 0,
        responses: totals.get(row.id)?.contacts ?? 0,
      })));
      setLoadState("ready");
    })();
    return () => {
      active = false;
    };
  }, [userId, statsTick]);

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
      verification.refresh();
      notifyProfileUpdated();
    }
  };

  if (showForm) {
    return (
      <ListingForm
        onClose={() => setShowForm(false)}
        initialKind={postKind ?? "service"}
        onPublished={refreshListings}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f2f2ef] pb-28 text-[#171717]">
      <div className="mx-auto w-full max-w-xl px-4 pt-3.5 md:max-w-3xl lg:max-w-4xl">
        <header className="flex items-center justify-between gap-3">
          <BrandLogo />
          <div className="flex items-center gap-2">
            <CurrencySelect />
            <LanguageSelect compact />
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Уведомления"
              className="relative flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[#e6e4df] bg-white"
            >
              <Bell className="h-[18px] w-[18px]" />
              <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-rose-600 ring-2 ring-white" />
            </button>
            <div className="flex h-[38px] w-[38px] items-center justify-center overflow-hidden rounded-full border border-[#e0bba7] bg-[#e9c9b6] text-xs font-bold text-[#6b3f2a]">
              {profiles[role].photos[0] || avatarPhoto ? (
                <img
                  src={profiles[role].photos[0] ?? avatarPhoto ?? ""}
                  alt="Ваше фото"
                  className="h-full w-full object-cover"
                />
              ) : (
                avatarInitial
              )}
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
                ? "Ваш профиль, объявления и статистика"
                : "Объявления, бронирования и диалоги"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="inline-flex h-[42px] items-center gap-1.5 rounded-full bg-[#1f4d36] px-4 text-[13.5px] font-semibold text-white shadow-[0_8px_18px_-10px_rgba(31,77,54,0.8)]"
          >
            <Plus className="h-4 w-4" />
            Выложить объявление
          </button>
        </div>

        <SavedListings key={"saved"+userId} />
        {access.discounts.map(d => (
          <section key={d.plan} className="mt-3 rounded-2xl border border-[#bfd4c8] bg-[#edf4ef] p-4 text-sm text-[#204c39]">
            <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
              <h2>Скидка {d.percent}% · {planNames[d.plan]}</h2>
              <span><s className="mr-2 font-normal text-stone-500">{planPrice(d.plan)}</s>{planPrice(d.plan,d.percent)}</span>
            </div>
            <p className="mt-1 text-xs">На первый месяц · {discountTerm(d)}</p>
          </section>
        ))}
        {access.gift && access.expires && <p className="mt-3 rounded-2xl bg-[#e6efe9] p-4 text-sm text-[#204c39]">
          Подарок · <b>{planNames[access.gift]}</b> до {new Date(access.expires).toLocaleString("ru-RU")}. Без списаний.
          {access.gift !== access.plan && <> Действует более высокий тариф {planNames[access.plan]}.</>}
        </p>}
        {userId && developerId === userId && (
          <a href="/developer" target="_blank" rel="noopener noreferrer"
            className="mt-4 flex items-center justify-between rounded-2xl border border-[#bfd4c8] bg-[#edf4ef] px-4 py-3 text-sm font-bold text-[#204c39]">
            Кабинет разработчика <span aria-hidden="true">↗</span>
          </a>
        )}
        <div className="segments mt-4 inline-flex gap-1 rounded-xl bg-[#e9e8e4] p-1">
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

        {userId && loadState === "ready" && (
          <section aria-label="Метрика" className="mt-5">
            <h2 className="text-lg font-bold tracking-tight">Метрика</h2>
            {metrics ? <AccountMetrics owner={userId} performer={isPerformer} key={"metrics"+userId+role} data={metrics} count={listingsCount} /> :
              <button onClick={refreshListings} className="text-sm text-red-700">Не удалось загрузить метрику. Повторить</button>}
          </section>
        )}

        {userId && loadState === "ready" ? (
          <MyListings key={userId} items={owned} ownerId={userId} refresh={refreshListings} />
        ) : (
          <section className="mt-4 rounded-2xl border border-[#eae8e3] bg-white p-3.5">
            <h2 className="mb-3 text-base font-bold tracking-tight">Мои объявления</h2>
            {!ready ? (
              <p role="status" className="text-sm">Проверяем вход…</p>
            ) : !userId ? (
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f2f2ef] text-[#8a877f]">
                  <Mail className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-semibold">
                    {ready ? "Войдите или зарегистрируйтесь" : "Проверяем вход…"}
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[#77746d]">
                    {linkExpired
                      ? "Ссылка недействительна или устарела. Запросите новую."
                      : standalone ? "Если вход не перенёсся, войдите в браузере и добавьте Donely на главный экран заново." : "Войдите с почтой, с которой вы публиковали объявления."}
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
            ) : loadState === "loading" ? (
              <p role="status" className="text-sm">Загрузка объявлений…</p>
            ) : (
              <div role="alert" className="text-sm">
                Не удалось загрузить объявления.
                <button onClick={refreshListings} className="ml-2 font-semibold text-[#1f4d36]">Обновить</button>
              </div>
            )}
            </section>
        )}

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
          verified={verification.record?.value?.status==="approved"}
          profile={profiles[role]}
          onSave={(next) => void saveProfile(role, next)}
        />

        <section className="mt-4 rounded-2xl border border-[#eae8e3] bg-white p-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[14px] font-bold tracking-tight">Статистика</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#e6efe9] px-2 py-0.5 text-[10.5px] font-bold text-[#1f4d36]">
              <ShieldCheck className="h-3 w-3" />
              {planNames[access.plan]}
            </span>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-xl bg-[#f7f6f2] px-3 py-2.5">
              <div className="text-[11px] text-[#8a877f]">Объявления</div>
              <div className="mt-0.5 text-lg font-bold leading-none">
                {listingsCount}
                <span className="text-[11.5px] font-medium text-[#a3a099]">
                  {" "}
                  / {premium ? "∞" : 20}
                </span>
              </div>
            </div>
            <div className="rounded-xl bg-[#f7f6f2] px-3 py-2.5">
              <div className="text-[11px] text-[#8a877f]">Просмотры</div>
              <div className="mt-0.5 text-lg font-bold leading-none">
                {metrics ? totalViews : "—"}
              </div>
            </div>
            <div className="rounded-xl bg-[#f7f6f2] px-3 py-2.5">
              <div className="text-[11px] text-[#8a877f]">Контакты</div>
              <div className="mt-0.5 text-lg font-bold leading-none">
                {metrics ? totalContacts : "—"}
              </div>
            </div>
            <div className="rounded-xl bg-[#f7f6f2] px-3 py-2.5">
              <div className="text-[11px] text-[#8a877f]">Фото всего</div>
              <div className="mt-0.5 text-lg font-bold leading-none">
                {myPhotosCount}
              </div>
            </div>
          </div>
          <ul className="mt-2.5 grid gap-1.5 text-[11.5px] text-[#77746d]">
            <li className="flex items-center gap-1.5">
              <Check className="h-3 w-3 text-[#1f4d36]" />
              {premium ? "Без лимита на число объявлений и фотографий" : "До 20 объявлений и 30 фото в каждом"}
            </li>
            <li className="flex items-center gap-1.5">
              <Check className="h-3 w-3 text-[#1f4d36]" />
              Приоритет в поиске, бейдж «Проверен» — после проверки профиля
            </li>
            <li className="flex items-center gap-1.5">
              <Check className="h-3 w-3 text-[#1f4d36]" />
              Бесплатно, пока оплата не подключена
            </li>
          </ul>
        </section>

        {email && (
          <section className="mt-4 rounded-2xl border border-[#eae8e3] bg-white p-3.5">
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
          </section>
        )}

        <DeviceSettings key={"device"+userId} loggedIn={!!userId} />
        <section className="mt-4 rounded-2xl border border-[#eae8e3] bg-white p-6 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#e6efe9] text-[#1f4d36]">
            <CalendarDays className="h-5 w-5" />
          </div>
          <h2 className="mt-3 text-lg font-semibold tracking-tight">
            {isPerformer
              ? "Пока нет записей"
              : "Пока нет бронирований"}
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
            {isPerformer
              ? "Когда клиенты начнут записываться через Donely, здесь появятся записи."
              : "Когда вы запишетесь к исполнителю или начнёте диалог, всё появится здесь."}
          </p>
          {!isPerformer && (
            <button
              type="button"
              onClick={onSearch}
              className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-[#1f4d36] px-5 text-[13px] font-semibold text-white"
            >
              Найти исполнителя
            </button>
          )}
        </section>

        <div className="mt-6 flex items-center gap-2 text-xs text-[#8a877f]">
          <Check className="h-3.5 w-3.5" />
          Данные обновлены только что
        </div>
      </div>

      {pickerOpen && (
        <div
          className="fixed inset-0 z-[75] flex items-end justify-center bg-black/40 p-4 pb-[max(16px,env(safe-area-inset-bottom))] sm:items-center"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-4 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.5)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold tracking-tight">
                  Что выложить?
                </h2>
                <p className="mt-1 text-[12.5px] text-[#77746d]">
                  Товар или услугу — выберите и заполните форму.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Закрыть"
                className="grid h-8 w-8 place-items-center rounded-full border border-[#e6e4df] bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 grid gap-2">
              {(
                [
                  {
                    kind: "product" as const,
                    icon: Store,
                    title: "Товар",
                    text: "Техника, мебель, одежда, детские вещи и другое",
                  },
                  {
                    kind: "service" as const,
                    icon: Wrench,
                    title: "Услуга",
                    text: "Ремонт, уборка, красота, обучение и другое",
                  },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.kind}
                    type="button"
                    onClick={() => {
                      setPostKind(item.kind);
                      setPickerOpen(false);
                      setShowForm(true);
                    }}
                    className="flex items-center gap-3 rounded-2xl border border-[#eae8e3] bg-[#f7f6f2] px-3 py-3 text-left transition hover:border-[#1f4d36]/40"
                  >
                    <span className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-[#e6efe9] text-[#1f4d36]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13.5px] font-bold">
                        {item.title}
                      </span>
                      <span className="mt-0.5 block text-[11.5px] leading-snug text-[#77746d]">
                        {item.text}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-center text-[10.5px] text-[#a3a099]">
              {premium ? "Premium · без лимита объявлений и фото" : "Бесплатно · до 20 объявлений и 30 фото в каждом"}
            </p>
          </div>
        </div>
      )}

      <div className="mx-auto w-full max-w-xl px-4 md:max-w-3xl lg:max-w-4xl">
      <section className="mt-4 rounded-2xl border border-[#eae8e3] bg-white p-3.5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#1f4d36]" />
          <h2 className="text-[14px] font-bold tracking-tight">
            Проверка профиля
          </h2>
        </div>
        <p className="mt-1 text-[11.5px] leading-relaxed text-[#77746d]">
          Бейдж «Проверен» получают только профили, которые мы проверили вручную.
          Если вы измените имя, телефон или добавите второй профиль, понадобится повторная проверка.
        </p>
        {userId ? <VerificationForm key={userId} state={verification}/> : (
          <p className="mt-2 text-[11.5px] text-[#8a877f]">
            Войдите, чтобы запросить проверку.
          </p>
        )}
      </section>

      <section className="mt-4 rounded-2xl border border-[#eae8e3] bg-white p-3.5">
        <h2 className="text-[14px] font-bold tracking-tight">Документы</h2>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {(
            [
              ["terms", "Условия использования"],
              ["privacy", "Конфиденциальность"],
              ["cookies", "Cookie"],
            ] as const
          ).map(([doc, label]) => (
            <button
              key={doc}
              type="button"
              onClick={() => onOpenLegal?.(doc)}
              className="h-8 rounded-full border border-[#e6e4df] bg-white px-3 text-[11.5px] font-semibold text-[#55524c]"
            >
              {label}
            </button>
          ))}
        </div>

        {email && (
          <div className="mt-4 border-t border-[#efede8] pt-3">
            {confirmDelete ? (
              <div className="rounded-xl bg-[#fdecea] p-3">
                <p className="text-[11.5px] leading-relaxed text-[#9f2d20]">
                  Аккаунт, профиль, объявления, чаты и статистика будут удалены
                  навсегда. Продолжить?
                </p>
                {deleteError && (
                  <p className="mt-1 text-[11px] font-semibold text-[#9f2d20]">
                    {deleteError}
                  </p>
                )}
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => {
                      if (!supabase) return;
                      setDeleting(true);
                      setDeleteError(null);
                      void supabase
                        .rpc("delete_my_account")
                        .then(async ({ error }) => {
                          setDeleting(false);
                          if (error) {
                            setDeleteError(error.message);
                            return;
                          }
                          await signOut();
                          window.location.reload();
                        });
                    }}
                    className="h-8 rounded-full bg-[#b42318] px-3.5 text-[11.5px] font-semibold text-white disabled:opacity-60"
                  >
                    {deleting ? "Удаляем…" : "Удалить навсегда"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="h-8 rounded-full border border-[#dcd9d3] bg-white px-3 text-[11.5px] font-semibold text-[#55524c]"
                  >
                    Отмена
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="text-[11.5px] font-semibold text-[#b42318] underline-offset-4 hover:underline"
              >
                Удалить аккаунт и все данные
              </button>
            )}
          </div>
        )}
      </section>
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
