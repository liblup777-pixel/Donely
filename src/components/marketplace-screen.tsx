"use client";

import { ListingOverlay, useListingSelection } from "@/components/ui/listing-overlay";
import { BrandLogo } from "@/components/ui/brand";
import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import {
  ArrowLeft,
  Building2,
  LogIn,
  MapPin,
  MessageSquare,
  Navigation,
} from "lucide-react";

import { ErrorBoundary } from "@/components/ui/error-boundary";
import {
  DetailSection,
  InfoRows,
} from "@/components/ui/listing-sections";
import { LocationSelect } from "@/components/ui/location-select";
import { NotchedProjectCard } from "@/components/ui/notched-project-card";
import { LanguageSelect } from "@/components/ui/language-select";
import { ListingActions } from "./listing-actions";
import { ReportButton } from "@/components/ui/report-button";
import { SellCarForm } from "@/components/sell-car-form";
import { isSupabaseConfigured, supabase, type ListingRow } from "@/lib/supabase";
import { SellListingForm } from "@/components/sell-listing-form";
import { AuthModal } from "@/components/auth-modal";
import { useAuth } from "@/lib/auth";
import { useProfileAvatar } from "@/lib/use-profile-avatar";
import { trackListingContact, trackListingView } from "@/lib/listing-events";
import { startChat, type ChatTarget } from "@/lib/chat";
import { usePhotoSwipe } from "@/components/ui/use-photo-swipe";
import { ServiceMap } from "@/components/ui/service-map";
import { defaultLocation, locationLabel } from "@/lib/locations";
import {
  cyprusUserCoords,
  cyprusUserLabel,
  listingInsights,
} from "@/lib/listings";

import { cn } from "@/lib/utils";

type MarketKind = "estate" | "auto";

const listingThemes = [
  "210 45% 28%",
  "150 45% 26%",
  "230 42% 30%",
  "30 48% 30%",
];

interface Listing {
  id?: string;
  badge: string;
  price: string;
  name: string;
  meta: string;
  tags: string[];
  image: string;
  photos?: string[];
  description?: string | null;
  ownerId?: string | null;
}

function ListingCard({
  listing,
  onOpen,
}: {
  listing: Listing;
  onOpen: (listing: Listing, photo: number) => void;
}) {
  return (
    <NotchedProjectCard
      onClick={photo => onOpen(listing, photo)}
      image={listing.image}
      photos={listing.photos}
      imageAlt={listing.name}
      title={listing.name}
      description={listing.meta}
      price={listing.price}
      badge={listing.badge}
      tags={listing.tags}
      surface="#f2f2ef"
      ariaLabel={`Открыть ${listing.name}`}
    />
  );
}

function paramLabel(tag: string, isEstate: boolean) {
  const t = tag.toLowerCase();
  if (t.includes("м²")) return "Площадь";
  if (t.includes("спальн") || t.includes("комнат")) return "Комнаты";
  if (t.includes("мест")) return "Мест";
  if (t.includes("км")) return "Пробег";
  if (["автомат", "механика"].includes(t)) return "Коробка";
  if (["бензин", "дизель", "гибрид", "электро"].includes(t)) return "Топливо";
  return isEstate ? "Особенности" : "Тип";
}

function ListingDetail({
  listing,
  index,
  isEstate,
  initialPhoto,
  onBack,
  onSend,
}: {
  listing: Listing;
  index: number;
  isEstate: boolean;
  initialPhoto: number;
  onBack: () => void;
  onSend: (text: string) => Promise<void>;
}) {
  const [city] = listing.meta.split(" · ");
  const photos =
    listing.photos && listing.photos.length > 0
      ? listing.photos
      : [listing.image];
  const [currentPhoto, setPhotoIndex] = useState(initialPhoto);
  const photoIndex = currentPhoto < photos.length ? currentPhoto : 0;
  const swipe = usePhotoSwipe(photos.length, step => {
    setPhotoIndex((photoIndex + step + photos.length) % photos.length);
  });
  const [lightbox, setLightbox] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const info = listingInsights(listing, isEstate, index);
  const theme = listingThemes[index % listingThemes.length];
  const seller = {
    initials: "ВЫ",
    name: "Автор объявления",
    meta: `Частное лицо · ${city}`,
  };

  useEffect(() => {
    if (listing.id) void trackListingView(listing.id);
  }, [listing.id]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(timer);
  }, [toast]);

  const sendMessage = () => {
    const text = message.trim();
    if (!text) return;
    setComposerOpen(false);
    void onSend(text).then(() => { setMessage(""); setToast("Сообщение отправлено"); }).catch(() => setToast("Не удалось отправить сообщение"));
  };

  const description =
    listing.description?.trim() || "Описание не указано.";

  const params: Array<[string, string]> = [
    ["Тип", listing.badge],
    ...listing.tags.map((tag): [string, string] => [paramLabel(tag, isEstate), tag]),
  ];

  return (
    <div className="min-h-screen bg-[#f2f2ef] pb-28 text-[#171717]">
      <header className="sticky top-0 z-10 border-b border-[#e7e5e4] bg-[#f2f2ef]">
        <div className="mx-auto flex w-full max-w-xl items-center gap-2.5 px-4 py-2.5 md:max-w-3xl lg:max-w-5xl xl:max-w-6xl">
          <button
            type="button"
            onClick={onBack}
            aria-label="Назад"
            className="flex h-9 w-9 flex-none items-center justify-center rounded-[10px] border border-[#e7e5e4] bg-white"
          >
            <ArrowLeft className="h-[18px] w-[18px]" />
          </button>
          <div className="min-w-0 flex-1 truncate text-[15px] font-semibold md:text-base">
            {listing.name}
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-xl md:max-w-3xl md:px-4 lg:max-w-5xl xl:max-w-6xl">
        <div
          {...swipe}
          className="[touch-action:pan-y_pinch-zoom] relative aspect-[16/10] w-full cursor-zoom-in overflow-hidden text-white md:mt-4 md:aspect-[16/7] md:rounded-2xl lg:aspect-[16/6]"
          style={{ "--theme-color": theme } as CSSProperties}
          onClick={() => setLightbox(true)}
        >
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${photos[photoIndex]})` }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to top, hsl(var(--theme-color) / 0.95), hsl(var(--theme-color) / 0.45) 48%, transparent 80%)",
            }}
          />
          <div className="relative flex h-full flex-col justify-end p-4 md:p-6 lg:p-8">
            <span className="self-start rounded-full bg-white/90 px-2 py-1 text-[9.5px] font-bold uppercase tracking-wider text-[#1f4d36] md:px-2.5 md:text-[10.5px]">
              {listing.badge}
            </span>
            <h1 className="mt-2 text-2xl font-bold leading-tight tracking-tight md:text-3xl lg:text-4xl">
              {listing.name}
            </h1>
            <div className="mt-0.5 text-xs text-white/75 md:text-sm">
              {listing.meta}
            </div>
          </div>
          <div className="absolute bottom-4 right-4 rounded-full bg-[#1f4d36] px-3 py-1.5 text-[13px] font-bold md:bottom-6 md:right-6 md:px-3.5 md:py-2 md:text-sm">
            {listing.price}
          </div>

          {photos.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Предыдущее фото"
                onClick={(event) => {
                  event.stopPropagation();
                  setPhotoIndex(
                    (index) => (index - 1 + photos.length) % photos.length
                  );
                }}
                className="absolute left-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black/35 text-lg backdrop-blur-md md:left-4"
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="Следующее фото"
                onClick={(event) => {
                  event.stopPropagation();
                  setPhotoIndex((index) => (index + 1) % photos.length);
                }}
                className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-black/35 text-lg backdrop-blur-md md:right-4"
              >
                ›
              </button>
              <span className="absolute right-3 top-3 rounded-full bg-black/35 px-2 py-0.5 text-[11px] font-semibold backdrop-blur-md md:right-4 md:top-4">
                {photoIndex + 1} / {photos.length}
              </span>
            </>
          )}
        </div>

      </div>

      <div className="mx-auto w-full max-w-xl px-4 pb-6 pt-5 md:max-w-3xl md:pt-6 lg:grid lg:max-w-5xl lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-start lg:gap-8 xl:max-w-6xl">
        <div className="min-w-0">
          <DetailSection title="Описание">
            <p className="text-sm leading-relaxed text-foreground/80">{description}</p>
          </DetailSection>

          <DetailSection title="Характеристики">
            <ul className="overflow-hidden rounded-xl border bg-white">
              {params.map(([label, value], i) => (
                <li
                  key={`${label}-${i}`}
                  className="flex items-center justify-between gap-3 border-b px-3.5 py-2.5 text-sm last:border-b-0"
                >
                  <span>{label}</span>
                  <span className="text-right text-xs text-muted-foreground">{value}</span>
                </li>
              ))}
            </ul>
          </DetailSection>

          <DetailSection
            title={isEstate ? "Район" : "Где забрать"}
            className="lg:mb-0"
          >
            <InfoRows rows={info.areaRows} />
          </DetailSection>
        </div>

        <div className="min-w-0">
          <DetailSection title="На карте">
            <ServiceMap
              coords={info.coords}
              themeColor={theme}
              distance={0}
              from={info.cityCenter ? null : cyprusUserCoords}
              label={info.mapLabel}
            />
            <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>
                {info.cityCenter ? city : `Вы здесь · ${cyprusUserLabel} → ${listing.meta}`}
              </span>
              <a
                href={info.routeUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border bg-white px-2.5 py-1.5 font-semibold text-foreground"
              >
                <Navigation className="h-3.5 w-3.5" />
                Маршрут
              </a>
            </div>
          </DetailSection>

          <DetailSection title="Автор объявления" className="mb-0">
            <div className="flex items-center gap-3 rounded-xl border bg-white p-3.5">
              <span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-[#e6efe9] text-xs font-bold text-[#1f4d36]">
                {seller.initials}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-bold">{seller.name}</span>
                <span className="mt-0.5 text-[11.5px] text-[#77746d]">
                  {seller.meta}
                </span>
              </span>
            </div>
          </DetailSection>

          {listing.id && <ListingActions id={listing.id} owner={listing.ownerId}/>}
          <div className="mt-5 flex items-center justify-between gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" />
              {listing.meta}
            </span>
            {listing.id && <ReportButton listingId={listing.id} />}
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[#e7e5e4] bg-white">
        <div className="mx-auto flex w-full max-w-xl gap-2 px-4 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5 md:max-w-3xl lg:max-w-5xl xl:max-w-6xl">
          <button
            type="button"
            onClick={() => {
              setComposerOpen(true);
              if (listing.id) void trackListingContact(listing.id);
            }}
            className="flex h-[42px] flex-1 items-center justify-center gap-1.5 rounded-[11px] bg-[#1f4d36] text-sm font-semibold text-white"
          >
            <MessageSquare className="h-4 w-4" />
            Написать
          </button>
        </div>
      </div>

      {composerOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/35"
          onClick={() => setComposerOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-t-2xl bg-white p-4"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <b className="text-sm">Сообщение</b>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Закрыть"
                className="text-xl leading-none text-[#77746d]"
              >
                ×
              </button>
            </div>
            <div className="mt-1 text-xs text-[#77746d]">
              {seller.name} · {listing.name}
            </div>
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={4}
              placeholder={
                isEstate
                  ? "Здравствуйте! Хочу посмотреть объект. Когда удобно?"
                  : "Здравствуйте! Хочу арендовать автомобиль. Какие условия?"
              }
              className="mt-3 w-full resize-none rounded-xl border border-[#e2dfd8] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#1f4d36]"
            />
            <button
              type="button"
              onClick={sendMessage}
              className="mt-2.5 w-full rounded-xl bg-[#1f4d36] px-4 py-2.5 text-sm font-semibold text-white"
            >
              Отправить
            </button>
          </div>
        </div>
      )}

      {lightbox && (
        <div
          {...swipe}
          className="[touch-action:pan-y_pinch-zoom] fixed inset-0 z-[90] flex items-center justify-center bg-black/90 p-4"
          onClick={() => setLightbox(false)}
        >
          <button
            type="button"
            aria-label="Закрыть"
            onClick={() => setLightbox(false)}
            className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/15 text-xl text-white backdrop-blur-md"
          >
            ×
          </button>
          <div
            className="relative flex h-full w-full items-center justify-center"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              src={photos[photoIndex]}
              alt={`${listing.name} — фото ${photoIndex + 1}`}
              className="max-h-full max-w-full rounded-xl object-contain"
            />
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Предыдущее фото"
                  onClick={() =>
                    setPhotoIndex(
                      (index) => (index - 1 + photos.length) % photos.length
                    )
                  }
                  className="absolute left-1 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-2xl text-white backdrop-blur-md md:left-4"
                >
                  ‹
                </button>
                <button
                  type="button"
                  aria-label="Следующее фото"
                  onClick={() =>
                    setPhotoIndex((index) => (index + 1) % photos.length)
                  }
                  className="absolute right-1 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-2xl text-white backdrop-blur-md md:right-4"
                >
                  ›
                </button>
                <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                  {photoIndex + 1} / {photos.length}
                </span>
              </>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-20 left-1/2 z-[80] -translate-x-1/2 rounded-full bg-[#171717] px-3.5 py-2 text-xs text-white">
          {toast}
        </div>
      )}
    </div>
  );
}

interface MarketplaceScreenProps {
  linked?: ListingRow | null;
  kind: MarketKind;
  onClose: () => void;
  onOpenCabinet?: () => void;
  onOpenChat?: (payload: ChatTarget) => void;
}

export function MarketplaceScreen({
  linked,
  kind,
  onClose,
  onOpenCabinet,
  onOpenChat,
}: MarketplaceScreenProps) {
  const [location, setLocation] = useState("all");
  const [estateTab, setEstateTab] = useState<"rent" | "buy" | "sell">(linked && linked.deal !== "rent" ? "buy" : "rent");
  const [autoTab, setAutoTab] = useState<"rent" | "buy" | "sell">(linked && linked.deal !== "rent" ? "buy" : "rent");
  const { selected, initialPhoto, openListing, closeListing } = useListingSelection<Listing>();
  const [dbListings, setDbListings] = useState<Listing[]>([]);
  const [syncTick, setSyncTick] = useState(0);
  const [authOpen, setAuthOpen] = useState(false);
  const { user } = useAuth();
  const { photo: profilePhoto, initial: profileInitial } = useProfileAvatar();
  const isEstate = kind === "estate";

  const tabs = isEstate
    ? [
        { id: "rent", label: "Снять" },
        { id: "buy", label: "Купить" },
        { id: "sell", label: "Продать" },
      ]
    : [
        { id: "rent", label: "Аренда" },
        { id: "buy", label: "Купить" },
        { id: "sell", label: "Продать" },
      ];

  const activeTab = isEstate ? estateTab : autoTab;
  const dbDeals = isEstate
    ? estateTab === "buy"
      ? ["buy", "sell"]
      : [estateTab]
    : autoTab === "buy"
      ? ["sale", "sell"]
      : [autoTab];

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setDbListings([]);
      return;
    }
    const client = supabase;
    let cancelled = false;
    const load = async () => {
      const { data, error } = await client
        .from("listings")
        .select("*")
        .eq("kind", kind)
        .in("deal", dbDeals)
        .order("created_at", { ascending: false });
      if (cancelled || error || !data) return;
      const mapped = (linked && !data.some(r => r.id === linked.id) ? [...data,linked] : data as ListingRow[]).map((row) => {
          const details = (row.details ?? {}) as Record<string, string>;
          const tags = isEstate
            ? [
                details.area && `${details.area} м²`,
                details.rooms &&
                  (details.rooms === "studio"
                    ? "студия"
                    : `${details.rooms} спальни`),
                details.owners && `${details.owners} собственник(а)`,
              ].filter(Boolean) as string[]
            : [
                details.year,
                details.mileage && `${details.mileage} км`,
                details.fuel,
                details.gearbox,
              ].filter(Boolean) as string[];
          const photos = (row.photos ?? []).filter(Boolean);
          const price = row.price
            ? `€${row.price.toLocaleString("ru-RU")}${
                row.deal === "rent" ? " / мес" : ""
              }`
            : "Цена по запросу";
          return {
            id: row.id,
            ownerId: row.owner_id,
            description: row.description,
            badge: row.deal === "rent" ? "Аренда" : "Продажа",
            price,
            name: row.title,
            meta: [locationLabel(row.city), row.address].filter(Boolean).join(" · "),
            tags: tags.slice(0, 3),
            photos,
            image:
              photos[0] ??
              (kind === "estate"
                ? "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80"
                : "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=800&q=80"),
          } satisfies Listing;
        });
      setDbListings(mapped);
      const target = mapped.find(row => row.id === linked?.id);
      if (target && new URLSearchParams(window.location.search).has("listing")) openListing(target, 0);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [kind, dbDeals.join(","), isEstate, syncTick]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const client = supabase;
    const channel = client
      .channel("donely-listings-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "listings" },
        () => setSyncTick((t) => t + 1)
      )
      .subscribe();
    return () => {
      client.removeChannel(channel);
    };
  }, []);

  const myListings = dbListings.filter(
    (listing) => listing.ownerId && listing.ownerId === user?.id
  );

  const listings = dbListings.filter(listing =>
    activeTab !== "sell" && (location === "all" || listing.meta.split(" · ")[0] === locationLabel(location))
  );

  return (
    <div className="min-h-screen bg-[#f2f2ef] pb-28 text-[#171717]">
      <div className="mx-auto w-full max-w-xl px-4 md:max-w-3xl lg:max-w-5xl xl:max-w-6xl pt-3.5">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <BrandLogo />
          <div className="flex items-center gap-1.5">
            <LanguageSelect compact />
            <LocationSelect
              value={location}
              onChange={setLocation}
            />
            <button
              type="button"
              onClick={onOpenCabinet}
              aria-label="Открыть личный кабинет"
              className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#e0bba7] bg-[#e9c9b6] text-xs font-bold text-[#6b3f2a]"
            >
              {profilePhoto ? (
                <img
                  src={profilePhoto}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                profileInitial
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e6e4df] bg-white"
            >
              <ArrowLeft className="h-[17px] w-[17px]" />
            </button>
          </div>
        </header>

        <div className="mt-5">
          <h1 className="text-[32px] font-bold leading-none tracking-[-0.045em] sm:text-4xl">
            {isEstate ? "Недвижимость" : "Авто"}
          </h1>
          <p className="mt-2 text-[13.5px] text-[#77746d]">
            {isEstate
              ? "Квартиры и виллы от собственников и проверенных агентств"
              : "Аренда и продажа автомобилей на Кипре"}
          </p>
        </div>

        <div className="mt-4 inline-flex gap-1 rounded-xl bg-[#e9e8e4] p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                isEstate
                  ? setEstateTab(tab.id as "rent" | "buy" | "sell")
                  : setAutoTab(tab.id as "rent" | "buy" | "sell")
              }
              className={cn(
                "h-8 rounded-[9px] px-3.5 text-xs font-semibold",
                activeTab === tab.id
                  ? "bg-white text-[#171717] shadow-sm"
                  : "text-[#77746d]"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {isEstate && estateTab === "sell" ? (
          !user ? (
            <div className="mt-4 rounded-2xl border border-[#eae8e3] bg-white p-6 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#e6efe9] text-[#1f4d36]">
                <LogIn className="h-5 w-5" />
              </div>
              <h2 className="mt-3 text-lg font-semibold tracking-tight">
                Войдите, чтобы разместить объект
              </h2>
              <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
                Понадобится только e-mail — пришлём ссылку для входа.
                Объявление появится у всех покупателей.
              </p>
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="mt-4 inline-flex h-11 items-center justify-center rounded-xl bg-[#1f4d36] px-5 text-[13.5px] font-semibold text-white"
              >
                Войти по e-mail
              </button>
            </div>
          ) : (
          <>
            <SellListingForm
              key={location}
              defaultCity={location === "all" ? defaultLocation : location}
              onPublished={() => setSyncTick((t) => t + 1)}
            />
            {myListings.length > 0 && (
              <section className="mt-8">
                <h2 className="text-lg font-semibold tracking-tight">
                  Опубликованные объекты
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Видны всем покупателям на вкладке «Купить»
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                  {myListings.map((listing, index) => (
                    <ListingCard
                      key={listing.id ?? `${listing.name}-${index}`}
                      listing={listing}
                      onOpen={openListing}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
          )
        ) : !isEstate && autoTab === "sell" ? (
          !user ? (
            <div className="mt-4 rounded-2xl border border-[#eae8e3] bg-white p-6 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#e6efe9] text-[#1f4d36]">
                <LogIn className="h-5 w-5" />
              </div>
              <h2 className="mt-3 text-lg font-semibold tracking-tight">
                Войдите, чтобы продать автомобиль
              </h2>
              <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
                Понадобится только e-mail — пришлём ссылку для входа.
              </p>
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="mt-4 inline-flex h-11 items-center justify-center rounded-xl bg-[#1f4d36] px-5 text-[13.5px] font-semibold text-white"
              >
                Войти по e-mail
              </button>
            </div>
          ) : (
          <>
            <SellCarForm
              key={location}
              defaultCity={location === "all" ? defaultLocation : location}
              onPublished={() => setSyncTick((t) => t + 1)}
            />
            {myListings.length > 0 && (
              <section className="mt-8">
                <h2 className="text-lg font-semibold tracking-tight">
                  Опубликованные автомобили
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Видны всем покупателям на вкладке «Купить»
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                  {myListings.map((listing, index) => (
                    <ListingCard
                      key={listing.id ?? `${listing.name}-${index}`}
                      listing={listing}
                      onOpen={openListing}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
          )
        ) : (
          <>
            {listings.length === 0 && (
              <div className="mt-4 rounded-2xl border border-[#eae8e3] bg-white p-8 text-center">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#e6efe9] text-[#1f4d36]">
                  <Building2 className="h-5 w-5" />
                </div>
                <h2 className="mt-3 text-lg font-semibold tracking-tight">
                  Пока нет объявлений
                </h2>
                <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
                  Здесь появятся реальные объекты, которые разместят
                  пользователи. Станьте первым — нажмите «Продать».
                </p>
              </div>
            )}
            <div className="mt-4 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-y-4">
              {listings.map((listing) => (
                <ListingCard
                  key={listing.id ?? listing.name}
                  listing={listing}
                  onOpen={openListing}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {selected && (
        <ListingOverlay title={selected.name} onClose={closeListing}>
          <ErrorBoundary
            key={selected.name}
            fallback={
              <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
                <div className="text-lg font-bold">Не удалось показать объявление</div>
                <p className="max-w-sm text-sm text-muted-foreground">
                  Попробуйте открыть его ещё раз — остальные разделы работают.
                </p>
                <button
                  type="button"
                  onClick={closeListing}
                  className="mt-2 h-10 rounded-xl bg-[#1f4d36] px-5 text-sm font-semibold text-white"
                >
                  Назад к объявлениям
                </button>
              </div>
            }
          >
            <ListingDetail
              listing={selected}
              initialPhoto={initialPhoto}
              index={Math.max(0, listings.indexOf(selected))}
              isEstate={isEstate}
              onBack={closeListing}
              onSend={async (text) => {
                if (!user) {
                  closeListing();
                  setAuthOpen(true);
                  return;
                }
                const chatId = await startChat({
                  userId: user.id,
                  peerId: selected.ownerId ?? null,
                  listingId: selected.id ?? null,
                  listingTitle: selected.name,
                  peerName: "Автор объявления",
                  message: text,
                  city: selected.meta.split(" · ")[0],
                });
                onOpenChat?.({ chatId, name: "Автор объявления", service: selected.name, message: text });
              }}
            />
          </ErrorBoundary>
        </ListingOverlay>
      )}
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
