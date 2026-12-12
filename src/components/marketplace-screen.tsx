"use client";

import { BrandLogo } from "@/components/ui/brand";
import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import {
  ArrowLeft,
  LogIn,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  Star,
} from "lucide-react";

import { ErrorBoundary } from "@/components/ui/error-boundary";
import {
  DetailSection,
  InfoRows,
  PriceCompare,
  ReviewList,
} from "@/components/ui/listing-sections";
import { LocationSelect } from "@/components/ui/location-select";
import { NotchedProjectCard } from "@/components/ui/notched-project-card";
import { SellCarForm } from "@/components/sell-car-form";
import { isSupabaseConfigured, supabase, type ListingRow } from "@/lib/supabase";
import { SellListingForm } from "@/components/sell-listing-form";
import { AuthModal } from "@/components/auth-modal";
import { useAuth } from "@/lib/auth";
import { ServiceMap } from "@/components/ui/service-map";
import { defaultLocation } from "@/lib/locations";
import {
  cyprusUserCoords,
  cyprusUserLabel,
  formatEuro,
  listingInsights,
} from "@/lib/listings";

import { cn } from "@/lib/utils";

type MarketKind = "estate" | "auto";

interface Listing {
  badge: string;
  price: string;
  name: string;
  meta: string;
  tags: string[];
  image: string;
  ownerId?: string | null;
}

const estateListings: Record<"rent" | "buy", Listing[]> = {
  rent: [
    {
      badge: "Аренда",
      price: "€1 200 / мес",
      name: "2-комн. квартира",
      meta: "Лимассол · Гермасойя",
      tags: ["78 м²", "2 спальни", "мебель"],
      image:
        "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80",
    },
    {
      badge: "Аренда",
      price: "€2 400 / мес",
      name: "Вилла с бассейном",
      meta: "Пафос · Хлорака",
      tags: ["180 м²", "4 спальни", "бассейн"],
      image:
        "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=800&q=80",
    },
    {
      badge: "Аренда",
      price: "€650 / мес",
      name: "Студия",
      meta: "Никосия · центр",
      tags: ["38 м²", "1 комната"],
      image:
        "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80",
    },
    {
      badge: "Аренда",
      price: "€900 / мес",
      name: "Таунхаус",
      meta: "Ларнака · Финикудес",
      tags: ["110 м²", "3 спальни"],
      image:
        "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80",
    },
  ],
  buy: [
    {
      badge: "Продажа",
      price: "€285 000",
      name: "2-комн. квартира",
      meta: "Лимассол · Гермасойя",
      tags: ["78 м²", "2 спальни", "вид на море"],
      image:
        "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80",
    },
    {
      badge: "Продажа",
      price: "€520 000",
      name: "Вилла",
      meta: "Пафос · Хлорака",
      tags: ["180 м²", "4 спальни", "бассейн"],
      image:
        "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=800&q=80",
    },
    {
      badge: "Продажа",
      price: "€180 000",
      name: "Апартаменты",
      meta: "Никосия · Энгоми",
      tags: ["62 м²", "1 спальня"],
      image:
        "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80",
    },
    {
      badge: "Продажа",
      price: "€340 000",
      name: "Пентхаус",
      meta: "Ларнака · центр",
      tags: ["95 м²", "2 спальни", "терраса"],
      image:
        "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80",
    },
  ],
};

const autoListings: Record<"rent" | "sale", Listing[]> = {
  rent: [
    {
      badge: "Аренда",
      price: "€35 / день",
      name: "Toyota Corolla 2022",
      meta: "Лимассол · аэропорт",
      tags: ["автомат", "5 мест", "бензин"],
      image:
        "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=800&q=80",
    },
    {
      badge: "Аренда",
      price: "€45 / день",
      name: "Nissan Qashqai 2021",
      meta: "Пафос · центр",
      tags: ["автомат", "5 мест", "кроссовер"],
      image:
        "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=800&q=80",
    },
    {
      badge: "Аренда",
      price: "€15 / день",
      name: "Скутер Vespa",
      meta: "Айя-Напа",
      tags: ["автомат", "2 места"],
      image:
        "https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=800&q=80",
    },
    {
      badge: "Аренда",
      price: "€60 / день",
      name: "Багги CFMoto",
      meta: "Протарас",
      tags: ["2 места", "offroad"],
      image:
        "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80",
    },
  ],
  sale: [
    {
      badge: "Продажа",
      price: "€24 500",
      name: "BMW 320i 2019",
      meta: "Лимассол",
      tags: ["78 000 км", "автомат", "бензин"],
      image:
        "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=800&q=80",
    },
    {
      badge: "Продажа",
      price: "€32 000",
      name: "Toyota RAV4 2021",
      meta: "Никосия",
      tags: ["54 000 км", "гибрид", "автомат"],
      image:
        "https://images.unsplash.com/photo-1568844293986-8d0400bd4745?auto=format&fit=crop&w=800&q=80",
    },
    {
      badge: "Продажа",
      price: "€21 500",
      name: "Mercedes C200 2018",
      meta: "Ларнака",
      tags: ["96 000 км", "автомат", "дизель"],
      image:
        "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=800&q=80",
    },
    {
      badge: "Продажа",
      price: "€19 800",
      name: "Kia Sportage 2020",
      meta: "Пафос",
      tags: ["62 000 км", "автомат", "бензин"],
      image:
        "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=800&q=80",
    },
  ],
};

const listingThemes = [
  "210 45% 28%",
  "150 45% 26%",
  "230 42% 30%",
  "30 48% 30%",
];

function ListingCard({
  listing,
  onOpen,
}: {
  listing: Listing;
  onOpen: (listing: Listing) => void;
}) {
  return (
    <NotchedProjectCard
      onClick={() => onOpen(listing)}
      image={listing.image}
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
  onBack,
}: {
  listing: Listing;
  index: number;
  isEstate: boolean;
  onBack: () => void;
}) {
  const [city] = listing.meta.split(" · ");
  const [composerOpen, setComposerOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const info = listingInsights(listing, isEstate, index);
  const theme = listingThemes[index % listingThemes.length];
  const seller = isEstate
    ? { initials: "ДН", name: "Домус Недвижимость", meta: `Агентство · ${city}`, phone: "+357 99 123 456" }
    : { initials: "CM", name: "Cyprus Motors", meta: `Аренда и продажа · ${city}`, phone: "+357 99 654 321" };

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(timer);
  }, [toast]);

  const sendMessage = () => {
    if (!message.trim()) return;
    setComposerOpen(false);
    setMessage("");
    setToast("Сообщение отправлено");
  };

  const description = `${listing.name} в ${city}. ${
    listing.badge === "Аренда"
      ? isEstate
        ? "Долгосрочная аренда, объект готов к заселению."
        : "Аренда без скрытых платежей, страховка включена."
      : isEstate
        ? "Продажа напрямую от собственника, документы готовы к сделке."
        : "Продажа с проверенной историей и полным пакетом документов."
  } ${listing.tags.join(", ")}. Показ по договорённости.`;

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
          className="relative aspect-[16/10] w-full overflow-hidden text-white md:mt-4 md:aspect-[16/7] md:rounded-2xl lg:aspect-[16/6]"
          style={{ "--theme-color": theme } as CSSProperties}
        >
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${listing.image})` }}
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
              {listing.meta} · {info.mapLabel.split(" · ")[0]} от вас
            </div>
          </div>
          <div className="absolute right-3.5 top-3.5 flex items-center gap-1 rounded-full bg-black/30 px-2.5 py-1 text-xs font-semibold backdrop-blur-md md:right-5 md:top-5 md:text-sm">
            <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
            {info.rating.toFixed(1)} · {info.reviewsCount}
          </div>
          <div className="absolute bottom-4 right-4 rounded-full bg-[#1f4d36] px-3 py-1.5 text-[13px] font-bold md:bottom-6 md:right-6 md:px-3.5 md:py-2 md:text-sm">
            {listing.price}
          </div>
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

          <PriceCompare
            price={info.price}
            priceLabel={listing.price}
            unit={info.unit}
            market={info.market}
            format={formatEuro}
            marketHint={info.marketHint}
          />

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
              from={cyprusUserCoords}
              label={info.mapLabel}
            />
            <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>
                Вы здесь · {cyprusUserLabel} → {listing.meta}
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

          <DetailSection title={isEstate ? "Отзывы арендаторов и покупателей" : "Отзывы клиентов"}>
            <ReviewList reviews={info.reviews} />
          </DetailSection>

          <DetailSection title="Продавец" className="mb-0">
            <div className="flex items-center gap-3 rounded-xl border bg-white p-3.5">
              <span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-[#e6efe9] text-xs font-bold text-[#1f4d36]">
                {seller.initials}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-bold">{seller.name}</span>
                <span className="mt-0.5 flex items-center gap-1 text-[11.5px] text-[#77746d]">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  {info.rating.toFixed(1)} · {seller.meta}
                </span>
              </span>
              <a
                href={`tel:${seller.phone.replace(/\s/g, "")}`}
                className="hidden flex-none text-[12.5px] font-bold text-[#1f4d36] min-[400px]:block"
              >
                {seller.phone}
              </a>
            </div>
          </DetailSection>

          <div className="mt-5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5" />
            {listing.meta}
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[#e7e5e4] bg-white">
        <div className="mx-auto flex w-full max-w-xl gap-2 px-4 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5 md:max-w-3xl lg:max-w-5xl xl:max-w-6xl">
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="flex h-[42px] flex-1 items-center justify-center gap-1.5 rounded-[11px] bg-[#1f4d36] text-sm font-semibold text-white"
          >
            <MessageSquare className="h-4 w-4" />
            Написать
          </button>
          <a
            href={`tel:${seller.phone.replace(/\s/g, "")}`}
            className="flex h-[42px] items-center justify-center gap-1.5 rounded-[11px] border border-[#e7e5e4] bg-white px-4 text-sm font-semibold"
          >
            <Phone className="h-4 w-4" />
            Позвонить
          </a>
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

      {toast && (
        <div className="fixed bottom-20 left-1/2 z-[80] -translate-x-1/2 rounded-full bg-[#171717] px-3.5 py-2 text-xs text-white">
          {toast}
        </div>
      )}
    </div>
  );
}

interface MarketplaceScreenProps {
  kind: MarketKind;
  onClose: () => void;
  onOpenCabinet?: () => void;
}

export function MarketplaceScreen({
  kind,
  onClose,
  onOpenCabinet,
}: MarketplaceScreenProps) {
  const [location, setLocation] = useState(defaultLocation);
  const [estateTab, setEstateTab] = useState<"rent" | "buy" | "sell">("rent");
  const [autoTab, setAutoTab] = useState<"rent" | "buy" | "sell">("rent");
  const [selected, setSelected] = useState<Listing | null>(null);
  const [dbListings, setDbListings] = useState<Listing[]>([]);
  const [syncTick, setSyncTick] = useState(0);
  const [authOpen, setAuthOpen] = useState(false);
  const { user } = useAuth();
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
      setDbListings(
        (data as ListingRow[]).map((row) => {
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
          const price = row.price
            ? `€${row.price.toLocaleString("ru-RU")}${
                row.deal === "rent" ? " / мес" : ""
              }`
            : "Цена по запросу";
          return {
            ownerId: row.owner_id,
            badge: row.deal === "rent" ? "Аренда" : "Продажа",
            price,
            name: row.title,
            meta: row.address ? `${row.city} · ${row.address}` : row.city,
            tags: tags.slice(0, 3),
            image:
              row.photos?.[0] ??
              (kind === "estate"
                ? "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80"
                : "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=800&q=80"),
          } satisfies Listing;
        })
      );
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

  const listings = isEstate
    ? estateTab === "sell"
      ? []
      : [...dbListings, ...estateListings[estateTab]]
    : autoTab === "sell"
      ? []
      : [...dbListings, ...autoListings[autoTab === "buy" ? "sale" : "rent"]];

  if (selected) {
    return (
      <div className="fixed inset-0 z-[60] overflow-y-auto bg-[#f2f2ef]">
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
                onClick={() => setSelected(null)}
                className="mt-2 h-10 rounded-xl bg-[#1f4d36] px-5 text-sm font-semibold text-white"
              >
                Назад к объявлениям
              </button>
            </div>
          }
        >
          <ListingDetail
            listing={selected}
            index={Math.max(0, listings.indexOf(selected))}
            isEstate={isEstate}
            onBack={() => setSelected(null)}
          />
        </ErrorBoundary>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f2f2ef] pb-28 text-[#171717]">
      <div className="mx-auto w-full max-w-xl px-4 md:max-w-3xl lg:max-w-5xl xl:max-w-6xl pt-3.5">
        <header className="flex items-center justify-between gap-2">
          <BrandLogo />
          <div className="flex items-center gap-1.5">
            <LocationSelect
              value={location}
              onChange={setLocation}
              className="hidden min-[380px]:inline-flex"
            />
            <button
              type="button"
              onClick={onOpenCabinet}
              aria-label="Открыть личный кабинет"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#e0bba7] bg-[#e9c9b6] text-xs font-bold text-[#6b3f2a]"
            >
              А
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
              defaultCity={location}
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
                      key={`${listing.name}-${index}`}
                      listing={listing}
                      onOpen={setSelected}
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
              defaultCity={location}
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
                      key={`${listing.name}-${index}`}
                      listing={listing}
                      onOpen={setSelected}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
          )
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-y-4">
            {listings.map((listing) => (
              <ListingCard
                key={listing.name}
                listing={listing}
                onOpen={setSelected}
              />
            ))}
          </div>
        )}
      </div>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
