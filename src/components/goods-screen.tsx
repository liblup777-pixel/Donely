"use client";

import { ListingOverlay, useListingSelection } from "@/components/ui/listing-overlay";
import { BrandLogo } from "@/components/ui/brand";
import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import {
  ArrowLeft,
  Bell,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";

import { findCity, locationLabel, citySearchText } from "@/lib/locations";
import { LocationSelect } from "@/components/ui/location-select";
import { usePhotoSwipe } from "@/components/ui/use-photo-swipe";
import { ServiceMap } from "@/components/ui/service-map";
import { AuthModal } from "@/components/auth-modal";
import { NotchedProjectCard } from "@/components/ui/notched-project-card";
import { ListingActions } from "./listing-actions";
import { ReportButton } from "@/components/ui/report-button";
import { LanguageSelect } from "@/components/ui/language-select";
import { useAuth } from "@/lib/auth";
import { isSupabaseConfigured, supabase, type ListingRow } from "@/lib/supabase";
import { trackListingContact, trackListingView } from "@/lib/listing-events";
import { startChat, type ChatTarget } from "@/lib/chat";
import { useProfileAvatar } from "@/lib/use-profile-avatar";
import { cn } from "@/lib/utils";

type GoodsKind = "goods" | "service";

interface GoodsItem {
  id: string;
  ownerId: string | null;
  kind: GoodsKind;
  title: string;
  price: string;
  city: string;
  category: string;
  description: string;
  photos: string[];
  image: string;
  unit: string;
}

const fallbackPhoto =
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80";

const themes = ["210 40% 26%", "150 42% 26%", "260 34% 30%", "28 46% 30%"];

function priceLabel(row: ListingRow) {
  if (!row.price) return "Цена по договорённости";
  return `€${row.price.toLocaleString("ru-RU")}`;
}

function GoodsDetail({
  item,
  index,
  initialPhoto,
  onBack,
  onWrite,
}: {
  item: GoodsItem;
  index: number;
  initialPhoto: number;
  onBack: () => void;
  onWrite: (item: GoodsItem) => void;
}) {
  const photos = item.photos.length > 0 ? item.photos : [item.image];
  const [currentPhoto, setPhotoIndex] = useState(initialPhoto);
  const photoIndex = currentPhoto < photos.length ? currentPhoto : 0;
  const swipe = usePhotoSwipe(photos.length, step => {
    setPhotoIndex((photoIndex + step + photos.length) % photos.length);
  });
  const [lightbox, setLightbox] = useState(false);
  const theme = themes[index % themes.length];
  const city = findCity(item.city);

  useEffect(() => {
    void trackListingView(item.id);
  }, [item.id]);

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
            {item.title}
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
                "linear-gradient(to top, hsl(var(--theme-color) / 0.95), hsl(var(--theme-color) / 0.4) 48%, transparent 80%)",
            }}
          />
          <div className="relative flex h-full flex-col justify-end p-4 md:p-6 lg:p-8">
            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[9.5px] font-bold uppercase tracking-wider text-[#1f4d36] md:px-2.5 md:text-[10.5px]">
              {item.kind === "service" ? "Услуга" : "Товар"}
              <ShieldCheck className="h-3 w-3" />
            </span>
            <h1 className="mt-2 text-2xl font-bold leading-tight tracking-tight md:text-3xl lg:text-4xl">
              {item.title}
            </h1>
            <div className="mt-0.5 text-xs text-white/75 md:text-sm">
              {item.city}
              {item.category ? ` · ${item.category}` : ""}
            </div>
          </div>
          <div className="absolute bottom-4 right-4 rounded-full bg-[#1f4d36] px-3 py-1.5 text-[13px] font-bold md:bottom-6 md:right-6 md:px-3.5 md:py-2 md:text-sm">
            {item.price}
          </div>

          {photos.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Предыдущее фото"
                onClick={(event) => {
                  event.stopPropagation();
                  setPhotoIndex(
                    (value) => (value - 1 + photos.length) % photos.length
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
                  setPhotoIndex((value) => (value + 1) % photos.length);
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

      <div className="mx-auto w-full max-w-xl px-4 pb-6 pt-5 md:max-w-3xl md:pt-6">
        <section>
          <h2 className="text-[15px] font-bold tracking-tight">Описание</h2>
          <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[#4b4844]">
            {item.description || "Описание не указано."}
          </p>
        </section>

        {city && (
          <section className="mt-4">
            <h2 className="mb-2 text-[15px] font-bold tracking-tight">На карте · {city.label}</h2>
            <ServiceMap coords={city.coords} from={null} themeColor={theme} distance={0} label="Центр города" />
          </section>
        )}

        <button
          type="button"
          onClick={() => {
            void trackListingContact(item.id);
            onWrite(item);
          }}
          className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1f4d36] text-[14px] font-semibold text-white shadow-[0_10px_20px_-12px_rgba(31,77,54,0.9)]"
        >
          <MessageSquare className="h-4 w-4" />
          Написать
        </button>
        <ListingActions id={item.id} owner={item.ownerId}/>
        <div className="mt-3 flex justify-center">
          <ReportButton listingId={item.id} />
        </div>
      </div>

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
              alt={`${item.title} — фото ${photoIndex + 1}`}
              className="max-h-full max-w-full rounded-xl object-contain"
            />
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Предыдущее фото"
                  onClick={() =>
                    setPhotoIndex(
                      (value) => (value - 1 + photos.length) % photos.length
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
                    setPhotoIndex((value) => (value + 1) % photos.length)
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
    </div>
  );
}

interface GoodsScreenProps {
  linked?: ListingRow | null;
  onOpenCabinet: () => void;
  onOpenNotifications?: () => void;
  onOpenChat: (payload: ChatTarget) => void;
}

function GoodsScreen({
  linked,
  onOpenCabinet,
  onOpenNotifications,
  onOpenChat,
}: GoodsScreenProps) {
  const { user } = useAuth();
  const { photo: avatarPhoto, initial: avatarInitial } = useProfileAvatar();
  const [items, setItems] = useState<GoodsItem[]>([]);
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("all");
  const [filter, setFilter] = useState<"all" | GoodsKind>("all");
  const { selected: selectedId, initialPhoto, openListing, closeListing } = useListingSelection<string>();
  useEffect(() => { if (linked) openListing(linked.id, 0); }, [linked]);
  const [authOpen, setAuthOpen] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const client = supabase;
    let cancelled = false;
    const load = async () => {
      const { data, error } = await client
        .from("listings")
        .select("*")
        .in("kind", ["goods", "service"])
        .order("created_at", { ascending: false });
      if (cancelled || error || !data) return;
      setItems(
        (linked && !data.some(r => r.id === linked.id) ? [...data, linked] : data as ListingRow[]).map((row) => {
          const details = (row.details ?? {}) as Record<string, string>;
          const photos = (row.photos ?? []).filter(Boolean);
          return {
            id: row.id,
            ownerId: row.owner_id,
            kind: row.kind === "service" ? "service" : "goods",
            title: row.title,
            price: priceLabel(row),
            city: locationLabel(row.city),
            category: details.category ?? "",
            description: row.description ?? "",
            photos,
            image: photos[0] ?? fallbackPhoto,
            unit: details.unit ?? "",
          } satisfies GoodsItem;
        })
      );
    };
    load();
    const channel = client
      .channel("goods-listings")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "listings" },
        () => void load()
      )
      .subscribe();
    return () => {
      cancelled = true;
      void client.removeChannel(channel);
    };
  }, []);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return items.filter((item) => {
      if (location !== "all" && item.city !== locationLabel(location)) return false;
      if (filter !== "all" && item.kind !== filter) return false;
      if (!normalized) return true;
      return `${item.title} ${citySearchText(item.city)} ${item.category} ${item.description}`
        .toLowerCase()
        .includes(normalized);
    });
  }, [items, filter, query, location]);

  const selected = items.find((item) => item.id === selectedId);

  return (
    <div className="mx-auto w-full max-w-xl px-4 pb-24 pt-3.5 md:max-w-3xl lg:max-w-5xl xl:max-w-6xl">
      <header className="flex items-center justify-between gap-2">
        <BrandLogo />
        <div className="flex items-center gap-1.5 sm:gap-2">
          <LanguageSelect compact />
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label="Уведомления"
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#e6e4df] bg-white"
          >
            <Bell className="h-[17px] w-[17px]" />
          </button>
          <button
            type="button"
            onClick={onOpenCabinet}
            aria-label="Открыть личный кабинет"
            className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-[#e0bba7] bg-[#e9c9b6] text-xs font-bold text-[#6b3f2a]"
          >
            {avatarPhoto ? (
              <img src={avatarPhoto} alt="Профиль" className="h-full w-full object-cover" />
            ) : (
              avatarInitial
            )}
          </button>
        </div>
      </header>

      <div className="mt-5 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[32px] font-bold leading-none tracking-[-0.045em] md:text-4xl">
            Товары и услуги
          </h1>
          <p className="mt-2 text-[13.5px] text-[#77746d]">
            Всё, что продают и предлагают люди рядом
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenCabinet}
          className="inline-flex h-[42px] flex-none items-center gap-1.5 rounded-full bg-[#1f4d36] px-4 text-[13.5px] font-semibold text-white shadow-[0_8px_18px_-10px_rgba(31,77,54,0.8)]"
        >
          <Plus className="h-4 w-4" />
          Выложить
        </button>
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <LocationSelect value={location} onChange={setLocation} className="self-start" />
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a3a099]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Что ищете?"
            className="h-10 w-full rounded-xl border border-[#e0ddd6] bg-white pl-9 pr-3 text-[13.5px] outline-none focus:border-[#9fbfae]"
          />
        </label>
        <div className="inline-flex gap-1 rounded-xl bg-[#e9e8e4] p-1">
          {(
            [
              ["all", "Все"],
              ["goods", "Товары"],
              ["service", "Услуги"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={cn(
                "h-8 rounded-[9px] px-3 text-xs font-semibold transition",
                filter === value
                  ? "bg-white text-[#171717] shadow-sm"
                  : "text-[#77746d]"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-2.5 mt-5 flex items-baseline justify-between text-xs text-[#8a877f]">
        <span>
          <b className="font-semibold text-[#171717]">{filtered.length}</b>{" "}
          {filtered.length === 1 ? "объявление" : "объявлений"}
        </span>
        <span>сначала новые</span>
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-y-4">
          {filtered.map((item) => (
            <NotchedProjectCard
              key={item.id}
              onClick={photo => openListing(item.id, photo)}
              image={item.image}
              photos={item.photos}
              imageAlt={item.title}
              title={item.title}
              description={item.category || item.city}
              price={item.price}
              badge={item.kind === "service" ? "Услуга" : "Товар"}
              tags={[item.city]}
              surface="#f2f2ef"
              ariaLabel={`Открыть ${item.title}`}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#d8d5ce] px-4 py-14 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#e6efe9] text-[#1f4d36]">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div className="mt-3 text-sm font-semibold">
            {items.length === 0 ? "Пока нет объявлений" : "Ничего не нашлось"}
          </div>
          <p className="mx-auto mt-1 max-w-sm text-[13px] text-[#77746d]">
            {items.length === 0
              ? "Станьте первым — выложите товар или услугу, это бесплатно."
              : "Попробуйте изменить запрос или фильтр."}
          </p>
          <button
            type="button"
            onClick={onOpenCabinet}
            className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#1f4d36] px-4 text-[13px] font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            Выложить объявление
          </button>
        </div>
      )}
      {selected && (
        <ListingOverlay title={selected.title} onClose={closeListing}>
          <GoodsDetail
            item={selected}
            index={items.findIndex((item) => item.id === selected.id)}
            initialPhoto={initialPhoto}
            onBack={closeListing}
            onWrite={(item) => {
              if (!user) {
                setAuthOpen(true);
                return;
              }
              void (async () => {
                const message = `Здравствуйте! Интересует: ${item.title}`;
                const chatId = await startChat({
                  userId: user.id,
                  peerId: item.ownerId,
                  listingId: item.id,
                  listingTitle: item.title,
                  peerName: "Автор объявления",
                  message,
                  city: item.city,
                });
                onOpenChat({
                  chatId,
                  name: "Автор объявления",
                  service: item.title,
                  message,
                });
              })().catch(() => window.alert("Не удалось отправить сообщение. Проверьте соединение и получателя."));
            }}
          />
          <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
        </ListingOverlay>
      )}
    </div>
  );
}

export { GoodsScreen, GoodsDetail };
