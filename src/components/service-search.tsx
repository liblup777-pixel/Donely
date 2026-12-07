"use client";

import { useMemo, useState } from "react";
import {
  GraduationCap,
  Hammer,
  HeartHandshake,
  MapPin,
  Palette,
  Scissors,
  SearchX,
  SprayCan,
  Wrench,
  Zap,
} from "lucide-react";

import {
  ActionSearchBar,
  type Action,
} from "@/components/ui/action-search-bar";
import { ServiceCard } from "@/components/ui/service-card";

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
  rating: number;
  reviews: number;
  distance: number;
  online?: boolean;
  imageUrl: string;
  themeColor: string;
}

const providers: Provider[] = [
  {
    id: "ivan",
    name: "Иван Петров",
    service: "Сантехник",
    district: "hamovniki",
    price: 1500,
    rating: 4.9,
    reviews: 128,
    distance: 1.2,
    imageUrl:
      "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=900&q=80",
    themeColor: "210 60% 28%",
  },
  {
    id: "elena",
    name: "Елена Морозова",
    service: "Мастер маникюра",
    district: "hamovniki",
    price: 1200,
    rating: 4.9,
    reviews: 210,
    distance: 0.8,
    imageUrl:
      "https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=900&q=80",
    themeColor: "330 55% 30%",
  },
  {
    id: "maria",
    name: "Мария Соколова",
    service: "Репетитор",
    district: "arbat",
    price: 2000,
    rating: 4.8,
    reviews: 94,
    distance: 2.4,
    online: true,
    imageUrl:
      "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=900&q=80",
    themeColor: "200 55% 28%",
  },
  {
    id: "sergey",
    name: "Сергей Волков",
    service: "Мастер на час",
    district: "arbat",
    price: 900,
    rating: 4.6,
    reviews: 54,
    distance: 2,
    imageUrl:
      "https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=900&q=80",
    themeColor: "85 45% 25%",
  },
  {
    id: "alexey",
    name: "Алексей Ким",
    service: "Электрик",
    district: "presnya",
    price: 1800,
    rating: 4.7,
    reviews: 76,
    distance: 3.1,
    imageUrl:
      "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=900&q=80",
    themeColor: "35 70% 28%",
  },
  {
    id: "anna",
    name: "Анна Лебедева",
    service: "Клининг",
    district: "zamoskvorechye",
    price: 2500,
    rating: 5,
    reviews: 41,
    distance: 1.8,
    imageUrl:
      "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=80",
    themeColor: "150 50% 25%",
  },
  {
    id: "dmitry",
    name: "Дмитрий Орлов",
    service: "Веб-дизайнер",
    district: "basmanny",
    price: 5000,
    rating: 4.9,
    reviews: 63,
    distance: 4.2,
    online: true,
    imageUrl:
      "https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=900&q=80",
    themeColor: "265 50% 30%",
  },
  {
    id: "olga",
    name: "Ольга Никитина",
    service: "Психолог",
    district: "presnya",
    price: 3500,
    rating: 4.9,
    reviews: 88,
    distance: 3.4,
    online: true,
    imageUrl:
      "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=900&q=80",
    themeColor: "345 50% 28%",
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

      <div className="mb-2.5 mt-6 flex items-baseline justify-between text-xs text-muted-foreground">
        <span>
          <b className="font-semibold text-foreground">{filtered.length}</b>{" "}
          {plural(filtered.length, "исполнитель", "исполнителя", "исполнителей")}{" "}
          рядом
        </span>
        <span>сначала рядом</span>
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-2 gap-3">
          {filtered.map((provider) => (
            <ServiceCard
              key={provider.id}
              imageUrl={provider.imageUrl}
              title={provider.name}
              subtitle={`${provider.service} · ${
                provider.online
                  ? "онлайн"
                  : `${provider.distance.toLocaleString("ru-RU")} км`
              }`}
              price={`от ${provider.price.toLocaleString("ru-RU")} ₽`}
              rating={provider.rating.toFixed(1)}
              themeColor={provider.themeColor}
            />
          ))}
        </div>
      ) : (
        <div className="col-span-2 flex flex-col items-center rounded-xl border border-dashed px-4 py-12 text-center">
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
