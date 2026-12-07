"use client";

import { useMemo, useState } from "react";
import {
  BadgeCheck,
  GraduationCap,
  Hammer,
  HeartHandshake,
  MapPin,
  Palette,
  Scissors,
  SearchX,
  SprayCan,
  Star,
  Wrench,
  Zap,
} from "lucide-react";

import {
  ActionSearchBar,
  type Action,
} from "@/components/ui/action-search-bar";

const services: Action[] = [
  {
    id: "santehnik",
    label: "Сантехник",
    description: "Ремонт",
    icon: <Wrench className="h-4 w-4 text-blue-500" />,
    short: "от 1 500 ₽",
    end: "Выезд",
  },
  {
    id: "elektrik",
    label: "Электрик",
    description: "Ремонт",
    icon: <Zap className="h-4 w-4 text-amber-500" />,
    short: "от 1 800 ₽",
    end: "Выезд",
  },
  {
    id: "master-na-chas",
    label: "Мастер на час",
    description: "Ремонт",
    icon: <Hammer className="h-4 w-4 text-orange-500" />,
    short: "от 900 ₽",
    end: "Выезд",
  },
  {
    id: "klining",
    label: "Клининг",
    description: "Уборка",
    icon: <SprayCan className="h-4 w-4 text-emerald-500" />,
    short: "от 2 500 ₽",
    end: "Выезд",
  },
  {
    id: "repetitor",
    label: "Репетитор",
    description: "Обучение",
    icon: <GraduationCap className="h-4 w-4 text-violet-500" />,
    short: "от 2 000 ₽",
    end: "Онлайн",
  },
  {
    id: "web-dizayner",
    label: "Веб-дизайнер",
    description: "IT",
    icon: <Palette className="h-4 w-4 text-sky-500" />,
    short: "от 5 000 ₽",
    end: "Онлайн",
  },
  {
    id: "manikyur",
    label: "Мастер маникюра",
    description: "Красота",
    icon: <Scissors className="h-4 w-4 text-pink-500" />,
    short: "от 1 200 ₽",
    end: "Выезд",
  },
  {
    id: "psiholog",
    label: "Психолог",
    description: "Помощь",
    icon: <HeartHandshake className="h-4 w-4 text-rose-500" />,
    short: "от 3 500 ₽",
    end: "Онлайн",
  },
];

const districts = [
  { value: "all", label: "Все районы" },
  { value: "hamovniki", label: "Хамовники" },
  { value: "arbat", label: "Арбат" },
  { value: "presnya", label: "Пресня" },
  { value: "zamoskvorechye", label: "Замоскворечье" },
  { value: "basmanny", label: "Басманный" },
];

const prices = [
  { value: "", label: "Любая цена" },
  { value: "1000", label: "До 1 000 ₽" },
  { value: "2000", label: "До 2 000 ₽" },
  { value: "5000", label: "До 5 000 ₽" },
  { value: "10000", label: "До 10 000 ₽" },
];

interface Provider {
  id: string;
  name: string;
  service: string;
  district: string;
  price: number;
  priceNote: string;
  rating: number;
  reviews: number;
  distance: number;
  online?: boolean;
  tags: string[];
  initials: string;
  tint: string;
}

const providers: Provider[] = [
  {
    id: "ivan",
    name: "Иван Петров",
    service: "Сантехник",
    district: "hamovniki",
    price: 1500,
    priceNote: "за выезд",
    rating: 4.9,
    reviews: 128,
    distance: 1.2,
    tags: ["Выезд сегодня", "Гарантия"],
    initials: "ИП",
    tint: "#e8f0fe",
  },
  {
    id: "elena",
    name: "Елена Морозова",
    service: "Мастер маникюра",
    district: "hamovniki",
    price: 1200,
    priceNote: "за услугу",
    rating: 4.9,
    reviews: 210,
    distance: 0.8,
    tags: ["Запись сегодня"],
    initials: "ЕМ",
    tint: "#fce7f3",
  },
  {
    id: "maria",
    name: "Мария Соколова",
    service: "Репетитор",
    district: "arbat",
    price: 2000,
    priceNote: "за час",
    rating: 4.8,
    reviews: 94,
    distance: 2.4,
    online: true,
    tags: ["Онлайн", "Первое занятие"],
    initials: "МС",
    tint: "#e0f2fe",
  },
  {
    id: "sergey",
    name: "Сергей Волков",
    service: "Мастер на час",
    district: "arbat",
    price: 900,
    priceNote: "за час",
    rating: 4.6,
    reviews: 54,
    distance: 2,
    tags: ["Мелкий ремонт"],
    initials: "СВ",
    tint: "#ecfccb",
  },
  {
    id: "alexey",
    name: "Алексей Ким",
    service: "Электрик",
    district: "presnya",
    price: 1800,
    priceNote: "за выезд",
    rating: 4.7,
    reviews: 76,
    distance: 3.1,
    tags: ["Выезд сегодня", "Гарантия"],
    initials: "АК",
    tint: "#fef3c7",
  },
  {
    id: "anna",
    name: "Анна Лебедева",
    service: "Клининг",
    district: "zamoskvorechye",
    price: 2500,
    priceNote: "за уборку",
    rating: 5,
    reviews: 41,
    distance: 1.8,
    tags: ["Свои средства"],
    initials: "АЛ",
    tint: "#dcfce7",
  },
  {
    id: "dmitry",
    name: "Дмитрий Орлов",
    service: "Веб-дизайнер",
    district: "basmanny",
    price: 5000,
    priceNote: "за проект",
    rating: 4.9,
    reviews: 63,
    distance: 4.2,
    online: true,
    tags: ["Портфолио"],
    initials: "ДО",
    tint: "#ede9fe",
  },
  {
    id: "olga",
    name: "Ольга Никитина",
    service: "Психолог",
    district: "presnya",
    price: 3500,
    priceNote: "за сессию",
    rating: 4.9,
    reviews: 88,
    distance: 3.4,
    online: true,
    tags: ["Первая консультация"],
    initials: "ОН",
    tint: "#ffe4e6",
  },
];

function plural(count: number, one: string, few: string, many: string) {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
  return many;
}

function ServiceSearch() {
  const [query, setQuery] = useState("");
  const [district, setDistrict] = useState("all");
  const [maxPrice, setMaxPrice] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const exactService = services.find(
      (service) => service.label.toLowerCase() === normalized
    )?.label;

    return providers
      .filter((provider) => {
        if (exactService && provider.service !== exactService) return false;

        if (
          !exactService &&
          normalized &&
          !`${provider.name} ${provider.service}`
            .toLowerCase()
            .includes(normalized)
        ) {
          return false;
        }

        if (district !== "all" && provider.district !== district) return false;
        if (maxPrice && provider.price > maxPrice) return false;

        return true;
      })
      .sort((a, b) => a.distance - b.distance);
  }, [query, district, maxPrice]);

  const activeFilters = district !== "all" || maxPrice !== null;

  const resetFilters = () => {
    setQuery("");
    setDistrict("all");
    setMaxPrice(null);
  };

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-8">
      <header className="flex items-center justify-between">
        <div className="text-xl font-bold tracking-tight">Donely</div>
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="h-3.5 w-3.5" />
          Москва
        </div>
      </header>

      <div className="mt-8">
        <h1 className="text-3xl font-bold tracking-tight">Найдите исполнителя</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Проверенные специалисты рядом с вами
        </p>
      </div>

      <div className="mt-5">
        <ActionSearchBar
          actions={services}
          query={query}
          onQueryChange={setQuery}
          label="Поиск услуги"
          placeholder="Сантехник, репетитор, дизайнер…"
          emptyText="Такой услуги пока нет"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <select
          value={district}
          onChange={(event) => setDistrict(event.target.value)}
          aria-label="Район"
          className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {districts.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <select
          value={maxPrice ?? ""}
          onChange={(event) =>
            setMaxPrice(event.target.value ? Number(event.target.value) : null)
          }
          aria-label="Цена"
          className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {prices.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        {activeFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="h-9 rounded-lg px-2 text-sm text-muted-foreground underline-offset-4 hover:underline"
          >
            Сбросить
          </button>
        )}
      </div>

      <div className="mt-6 mb-2.5 flex items-baseline justify-between text-xs text-muted-foreground">
        <span>
          <b className="font-semibold text-foreground">{filtered.length}</b>{" "}
          {plural(filtered.length, "исполнитель", "исполнителя", "исполнителей")}{" "}
          рядом
        </span>
        <span>сначала рядом</span>
      </div>

      {filtered.length > 0 ? (
        <div className="flex flex-col gap-2">
          {filtered.map((provider) => (
            <article
              key={provider.id}
              className="flex cursor-pointer items-center gap-3 rounded-xl border bg-card p-3.5 transition hover:shadow-sm"
            >
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                style={{ backgroundColor: provider.tint }}
              >
                {provider.initials}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-sm font-semibold">
                  {provider.name}
                  <BadgeCheck className="h-3.5 w-3.5 text-blue-500" />
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  <span>{provider.service}</span>
                  <span className="opacity-40">·</span>
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  <span>
                    {provider.rating} ({provider.reviews})
                  </span>
                  <span className="opacity-40">·</span>
                  <span>{provider.online ? "Онлайн" : `${provider.distance} км`}</span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {provider.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded bg-muted px-2 py-1 text-[11px] leading-none text-muted-foreground"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="whitespace-nowrap text-right">
                <div className="text-sm font-semibold">
                  от {provider.price.toLocaleString("ru-RU")} ₽
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {provider.priceNote}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center rounded-xl border border-dashed px-4 py-12 text-center">
          <SearchX className="h-6 w-6 text-muted-foreground" />
          <div className="mt-3 text-sm font-semibold">Ничего не нашлось</div>
          <div className="mt-1 text-sm text-muted-foreground">
            Попробуйте изменить запрос, район или цену
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-lg border bg-background px-3 py-2 text-sm"
          >
            Сбросить фильтры
          </button>
        </div>
      )}
    </div>
  );
}

export { ServiceSearch };
