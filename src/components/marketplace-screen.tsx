"use client";

import { useState } from "react";
import type { CSSProperties } from "react";
import { ArrowLeft, ArrowUpRight, MessageSquare, Phone } from "lucide-react";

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

function ListingCard({
  listing,
  index,
  onOpen,
}: {
  listing: Listing;
  index: number;
  onOpen: (listing: Listing) => void;
}) {
  const theme = listingThemes[index % listingThemes.length];

  return (
    <div
      className="group w-full"
      style={{ "--theme-color": theme } as CSSProperties}
    >
      <div className="relative">
        <button
          type="button"
          onClick={() => onOpen(listing)}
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

function ListingDetail({
  listing,
  isEstate,
  onBack,
}: {
  listing: Listing;
  isEstate: boolean;
  onBack: () => void;
}) {
  const [city] = listing.meta.split(" · ");
  const seller = isEstate
    ? { initials: "ДН", name: "Домус Недвижимость", meta: "Агентство · Лимассол", phone: "+357 99 123 456" }
    : { initials: "CM", name: "Cyprus Motors", meta: "Аренда и продажа · Лимассол", phone: "+357 99 654 321" };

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
    ["Локация", listing.meta],
    ["Тип", listing.badge],
    ...listing.tags.map((tag): [string, string] => ["Характеристика", tag]),
  ];

  const priceNote =
    listing.badge === "Аренда"
      ? isEstate
        ? "в месяц, коммунальные отдельно"
        : "за день, страховка включена"
      : isEstate
        ? "цена продажи, без комиссии"
        : "цена продажи, торг возможен";

  return (
    <div className="min-h-screen bg-[#f2f2ef] pb-28 text-[#171717]">
      <header className="sticky top-0 z-10 flex items-center gap-2.5 border-b border-[#e7e5e4] bg-[#f2f2ef] px-4 py-2.5">
        <button
          type="button"
          onClick={onBack}
          aria-label="Назад"
          className="flex h-9 w-9 flex-none items-center justify-center rounded-[10px] border border-[#e7e5e4] bg-white"
        >
          <ArrowLeft className="h-[18px] w-[18px]" />
        </button>
        <div className="min-w-0 flex-1 truncate text-[15px] font-semibold">
          {listing.name}
        </div>
      </header>

      <div className="mx-auto w-full max-w-xl">
        <div className="relative">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${listing.image})` }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          <div className="relative flex min-h-[260px] flex-col justify-end p-4 text-white">
            <span className="self-start rounded-full bg-white/90 px-2 py-1 text-[9.5px] font-bold uppercase tracking-wider text-[#1f4d36]">
              {listing.badge}
            </span>
            <div className="mt-2 text-[24px] font-bold leading-tight tracking-[-0.03em]">
              {listing.name}
            </div>
            <div className="mt-0.5 text-[12.5px] text-white/75">
              {listing.meta}
            </div>
            <div className="absolute right-4 bottom-4 rounded-full bg-[#1f4d36] px-3 py-1.5 text-[13px] font-bold">
              {listing.price}
            </div>
          </div>
        </div>

        <div className="grid gap-6 p-4">
          <section>
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#77746d]">
              Описание
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[#3f3d38]">
              {description}
            </p>
          </section>

          <section>
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#77746d]">
              Характеристики
            </h2>
            <ul className="mt-2 divide-y divide-[#e7e5e4] overflow-hidden rounded-xl border border-[#e7e5e4] bg-white">
              {params.map(([label, value], index) => (
                <li
                  key={`${label}-${index}`}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-[13.5px]"
                >
                  <span>{label}</span>
                  <span className="text-right text-[#77746d]">{value}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#77746d]">
              Цена
            </h2>
            <div className="mt-2 text-[28px] font-bold tracking-tight">
              {listing.price}
            </div>
            <div className="mt-1 text-[12px] text-[#77746d]">{priceNote}</div>
          </section>

          <section>
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#77746d]">
              Продавец
            </h2>
            <div className="mt-2 flex items-center gap-3 rounded-2xl border border-[#e7e5e4] bg-white p-3.5">
              <span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-[#e6efe9] text-xs font-bold text-[#1f4d36]">
                {seller.initials}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-bold">{seller.name}</span>
                <span className="mt-0.5 block text-[11.5px] text-[#77746d]">
                  {seller.meta}
                </span>
              </span>
              <a
                href={`tel:${seller.phone.replace(/\s/g, "")}`}
                className="flex-none text-[12.5px] font-bold text-[#1f4d36]"
              >
                {seller.phone}
              </a>
            </div>
          </section>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 flex gap-2 border-t border-[#e7e5e4] bg-white px-4 py-2.5">
        <button
          type="button"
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
  );
}

interface MarketplaceScreenProps {
  kind: MarketKind;
  onClose: () => void;
}

export function MarketplaceScreen({ kind, onClose }: MarketplaceScreenProps) {
  const [estateTab, setEstateTab] = useState<"rent" | "buy" | "sell">("rent");
  const [autoTab, setAutoTab] = useState<"rent" | "sale">("rent");
  const [selected, setSelected] = useState<Listing | null>(null);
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

  if (selected) {
    return (
      <ListingDetail
        listing={selected}
        isEstate={isEstate}
        onBack={() => setSelected(null)}
      />
    );
  }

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
              <ListingCard
                key={listing.name}
                listing={listing}
                index={index}
                onOpen={setSelected}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
