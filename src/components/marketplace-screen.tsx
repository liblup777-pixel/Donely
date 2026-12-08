"use client";

import { useState } from "react";
import type { CSSProperties } from "react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";

import { cn } from "@/lib/utils";

type MarketKind = "estate" | "auto";

interface Listing {
  badge: string;
  price: string;
  name: string;
  meta: string;
  tags: string[];
  image: string;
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

const DISC = 60;
const BLOCK = 74;
const FILLET = 24;
const SURFACE = "var(--background, #fff)";
const listingThemes = [
  "210 45% 28%",
  "150 45% 26%",
  "230 42% 30%",
  "30 48% 30%",
];

function ListingCard({ listing, index }: { listing: Listing; index: number }) {
  const theme = listingThemes[index % listingThemes.length];

  return (
    <div
      className="group w-full"
      style={{ "--theme-color": theme } as CSSProperties}
    >
      <div className="relative">
        <button
          type="button"
          aria-label={`Открыть ${listing.name}`}
          className="relative block aspect-square w-full overflow-hidden rounded-[22px] text-left transition-[box-shadow,transform] duration-500 group-hover:-translate-y-0.5"
          style={{
            boxShadow: "0 0 40px -20px hsl(var(--theme-color) / 0.55)",
          }}
        >
          <div
            className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-[1.06]"
            style={{ backgroundImage: `url(${listing.image})` }}
          />

          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to top, hsl(var(--theme-color) / 0.95), hsl(var(--theme-color) / 0.55) 44%, transparent 74%)",
            }}
          />

          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2 py-1 text-[9.5px] font-bold uppercase tracking-wider text-[#1f4d36]">
            {listing.badge}
          </span>

          <div className="absolute inset-x-0 bottom-0 flex flex-col p-3.5 pr-[66px] text-white">
            <div className="text-[19px] font-bold leading-none tracking-tight">
              {listing.price}
            </div>
            <div className="mt-1 text-[13px] font-semibold">{listing.name}</div>
            <div className="mt-0.5 text-[11px] text-white/70">
              {listing.meta}
            </div>
          </div>
        </button>

        <div
          aria-hidden
          className="pointer-events-none absolute bottom-0 right-0"
          style={{
            width: BLOCK,
            height: BLOCK,
            borderTopLeftRadius: BLOCK - DISC / 2,
            background: SURFACE,
          }}
        />
        {[
          { bottom: BLOCK, right: 0 },
          { bottom: 0, right: BLOCK },
        ].map((pos, i) => (
          <div
            key={i}
            aria-hidden
            className="pointer-events-none absolute"
            style={{
              ...pos,
              width: FILLET,
              height: FILLET,
              background: `radial-gradient(circle at top left, transparent ${FILLET - 0.5}px, ${SURFACE} ${FILLET}px)`,
            }}
          />
        ))}
        <span
          aria-hidden
          className="absolute bottom-0 right-0 flex items-center justify-center rounded-full bg-[#1f4d36] text-white shadow-[0_8px_18px_-8px_rgba(31,77,54,0.7)] transition-[transform,background] duration-300 group-hover:scale-105 group-hover:bg-[#173a29]"
          style={{ width: DISC, height: DISC }}
        >
          <ArrowUpRight className="h-5 w-5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {listing.tags.map((tag) => (
          <span
            key={tag}
            className="rounded-md bg-[#f1efe9] px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-[#6b6861]"
          >
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
}

interface MarketplaceScreenProps {
  kind: MarketKind;
  onClose: () => void;
}

export function MarketplaceScreen({ kind, onClose }: MarketplaceScreenProps) {
  const [estateTab, setEstateTab] = useState<"rent" | "buy" | "sell">("rent");
  const [autoTab, setAutoTab] = useState<"rent" | "sale">("rent");
  const isEstate = kind === "estate";

  const tabs = isEstate
    ? [
        { id: "rent", label: "Снять" },
        { id: "buy", label: "Купить" },
        { id: "sell", label: "Продать" },
      ]
    : [
        { id: "rent", label: "Аренда" },
        { id: "sale", label: "Продажа" },
      ];

  const activeTab = isEstate ? estateTab : autoTab;
  const listings = isEstate
    ? estateTab === "sell"
      ? []
      : estateListings[estateTab]
    : autoListings[autoTab];

  return (
    <div className="min-h-screen bg-[#f2f2ef] pb-28 text-[#171717]">
      <div className="mx-auto w-full max-w-xl px-4 pt-3.5">
        <header className="flex items-center justify-between gap-3">
          <div className="text-xl font-bold tracking-tight">Donely</div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e6e4df] bg-white"
          >
            <ArrowLeft className="h-[17px] w-[17px]" />
          </button>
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
                  : setAutoTab(tab.id as "rent" | "sale")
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
          <div className="mt-4 rounded-2xl border border-[#eae8e3] bg-white p-4">
            <h3 className="text-base font-bold tracking-tight">
              Разместить объект
            </h3>
            <p className="mt-1.5 text-[12.5px] text-[#77746d]">
              Бесплатная оценка и размещение. Покажем объявление покупателям и
              агентам.
            </p>
            <div className="mt-3 grid gap-2">
              <select className="h-9 rounded-lg border border-[#dcd9d3] bg-white px-3 text-sm">
                <option>Квартира</option>
                <option>Вилла</option>
                <option>Таунхаус</option>
                <option>Участок</option>
              </select>
              <select className="h-9 rounded-lg border border-[#dcd9d3] bg-white px-3 text-sm">
                <option>Лимассол</option>
                <option>Пафос</option>
                <option>Ларнака</option>
                <option>Никосия</option>
              </select>
              <input
                placeholder="Цена, €"
                className="h-9 rounded-lg border border-[#dcd9d3] bg-white px-3 text-sm"
              />
            </div>
            <button
              type="button"
              className="mt-3 h-10 w-full rounded-xl bg-[#1f4d36] text-sm font-bold text-white"
            >
              Разместить объект
            </button>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-x-2.5 gap-y-4">
            {listings.map((listing, index) => (
              <ListingCard key={listing.name} listing={listing} index={index} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
