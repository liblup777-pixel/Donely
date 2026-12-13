"use client";

import { ListingOverlay, useListingSelection } from "@/components/ui/listing-overlay";
import { BrandLogo } from "@/components/ui/brand";
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  Bell,
  Building2,
  Car,
  FileText,
  GraduationCap,
  Hammer,
  HeartHandshake,
  Home,
  Palette,
  PawPrint,
  Plane,
  Scissors,
  SearchX,
  Sparkles,
  SprayCan,
  Wrench,
  Wind,
  Zap,
} from "lucide-react";

import {
  ActionSearchBar,
  type Action,
} from "@/components/ui/action-search-bar";
import { ServiceCard } from "@/components/ui/service-card";
import {
  ServiceFilters,
  countActiveFilters,
  defaultFilters,
  type ServiceFilterState,
} from "@/components/ui/service-filters";
import { AppleSelect, PriceSelect } from "@/components/ui/filter-select";
import { AuthModal } from "@/components/auth-modal";
import { GoodsDetail } from "@/components/goods-screen";
import { LocationSelect } from "@/components/ui/location-select";
import { TariffScreen } from "@/components/tariff-screen";
import { LanguageSelect } from "@/components/ui/language-select";
import { districts, prices } from "@/lib/providers";
import { useProfileAvatar } from "@/lib/use-profile-avatar";
import { citySearchText, defaultLocation, locationLabel } from "@/lib/locations";
import { useAuth } from "@/lib/auth";
import { isSupabaseConfigured, supabase, type ListingRow } from "@/lib/supabase";
import { startChat, type ChatTarget } from "@/lib/chat";

const popular: Action[] = [
  {
    id: "santehnik",
    label: "Сантехник",
    description: "Ремонт",
    group: "Популярное",
    icon: <Wrench className="h-4 w-4 text-blue-500" />,
    short: "от €25",
    end: "Выезд",
  },
  {
    id: "elektrik",
    label: "Электрик",
    description: "Ремонт",
    group: "Популярное",
    icon: <Zap className="h-4 w-4 text-amber-500" />,
    short: "от €30",
    end: "Выезд",
  },
  {
    id: "master-na-chas",
    label: "Мастер на час",
    description: "Ремонт",
    group: "Популярное",
    icon: <Hammer className="h-4 w-4 text-orange-500" />,
    short: "от €15",
    end: "Выезд",
  },
  {
    id: "klining",
    label: "Клининг",
    description: "Уборка",
    group: "Популярное",
    icon: <SprayCan className="h-4 w-4 text-emerald-500" />,
    short: "от €45",
    end: "Выезд",
  },
  {
    id: "repetitor",
    label: "Репетитор",
    description: "Обучение",
    group: "Популярное",
    icon: <GraduationCap className="h-4 w-4 text-violet-500" />,
    short: "от €35",
    end: "Онлайн",
  },
  {
    id: "web-dizayner",
    label: "Веб-дизайнер",
    description: "IT",
    group: "Популярное",
    icon: <Palette className="h-4 w-4 text-sky-500" />,
    short: "от €85",
    end: "Онлайн",
  },
  {
    id: "manikyur",
    label: "Мастер маникюра",
    description: "Красота",
    group: "Популярное",
    icon: <Scissors className="h-4 w-4 text-pink-500" />,
    short: "от €20",
    end: "Выезд",
  },
  {
    id: "psiholog",
    label: "Психолог",
    description: "Помощь",
    group: "Популярное",
    icon: <HeartHandshake className="h-4 w-4 text-rose-500" />,
    short: "от €60",
    end: "Онлайн",
  },
];

interface ClusterGroup {
  group: string;
  name: string;
  icon: ReactNode;
  items: Array<[label: string, end: string]>;
}

const clusters: ClusterGroup[] = [
  {
    group: "Бытовой сервис и ремонт",
    name: "Клининг",
    icon: <SprayCan className="h-4 w-4 text-emerald-500" />,
    items: [
      ["Поддерживающая уборка", "Выезд"],
      ["Генеральная уборка вилл", "Выезд"],
      ["Уборка после ремонта", "Выезд"],
      ["Мытьё окон", "Выезд"],
    ],
  },
  {
    group: "Бытовой сервис и ремонт",
    name: "Инженерные системы",
    icon: <Wrench className="h-4 w-4 text-blue-500" />,
    items: [
      ["Сантехнические работы", "Выезд"],
      ["Электрика", "Выезд"],
      ["Сборка и ремонт мебели", "Выезд"],
    ],
  },
  {
    group: "Бытовой сервис и ремонт",
    name: "Климатическое оборудование",
    icon: <Wind className="h-4 w-4 text-cyan-500" />,
    items: [
      ["Чистка кондиционеров", "Выезд"],
      ["Заправка фреоном", "Выезд"],
      ["Монтаж кондиционеров", "Выезд"],
      ["Ремонт кондиционеров", "Выезд"],
    ],
  },
  {
    group: "Бытовой сервис и ремонт",
    name: "Бытовые услуги",
    icon: <Home className="h-4 w-4 text-orange-500" />,
    items: [
      ["Химчистка мягкой мебели", "Выезд"],
      ["Химчистка матрасов", "Выезд"],
      ["Мелкий бытовой ремонт («муж на час»)", "Выезд"],
    ],
  },
  {
    group: "Специалисты и индустрия красоты",
    name: "Beauty & Health",
    icon: <Scissors className="h-4 w-4 text-pink-500" />,
    items: [
      ["Маникюр", "Выезд"],
      ["Педикюр", "Выезд"],
      ["Парикмахерские услуги", "Выезд"],
      ["Косметология", "Салон"],
      ["Массаж с выездом", "Выезд"],
      ["Массаж в салоне", "Салон"],
    ],
  },
  {
    group: "Специалисты и индустрия красоты",
    name: "Образование",
    icon: <GraduationCap className="h-4 w-4 text-violet-500" />,
    items: [
      ["Репетитор по английскому", "Онлайн"],
      ["Репетитор по турецкому", "Онлайн"],
      ["Репетитор по русскому", "Онлайн"],
      ["Подготовка к школе", "Онлайн"],
      ["Подготовка к вузам", "Онлайн"],
    ],
  },
  {
    group: "Специалисты и индустрия красоты",
    name: "Консалтинг и бытовая помощь",
    icon: <FileText className="h-4 w-4 text-slate-500" />,
    items: [
      ["Юридическое сопровождение", "Онлайн"],
      ["Помощь в оформлении ВНЖ", "Онлайн"],
      ["Присяжные переводы документов", "Онлайн"],
      ["Услуги фотографа", "Выезд"],
      ["Услуги видеографа", "Выезд"],
    ],
  },
  {
    group: "Специалисты и индустрия красоты",
    name: "Уход за животными",
    icon: <PawPrint className="h-4 w-4 text-amber-600" />,
    items: [
      ["Ветеринарный врач на дом", "Выезд"],
      ["Груминг", "Выезд"],
      ["Передержка домашних животных", "Выезд"],
    ],
  },
  {
    group: "Аренда: недвижимость и транспорт",
    name: "Транспорт",
    icon: <Car className="h-4 w-4 text-blue-600" />,
    items: [
      ["Аренда автомобиля (краткосрочно)", "Аренда"],
      ["Аренда автомобиля (долгосрочно)", "Аренда"],
      ["Аренда скутера", "Аренда"],
      ["Аренда багги", "Аренда"],
      ["Аренда велосипеда", "Аренда"],
    ],
  },
  {
    group: "Аренда: недвижимость и транспорт",
    name: "Трансферы",
    icon: <Plane className="h-4 w-4 text-sky-500" />,
    items: [
      ["Трансфер из аэропорта Эрджан", "Трансфер"],
      ["Трансфер из аэропорта Ларнака", "Трансфер"],
      ["Межгородской трансфер", "Трансфер"],
    ],
  },
  {
    group: "Аренда: недвижимость и транспорт",
    name: "Жильё",
    icon: <Building2 className="h-4 w-4 text-emerald-600" />,
    items: [
      ["Аренда квартиры", "Аренда"],
      ["Аренда виллы", "Аренда"],
    ],
  },
];

const clusterServices: Action[] = clusters.flatMap((cluster, clusterIndex) =>
  cluster.items.map(([label, end], itemIndex) => ({
    id: `catalog-${clusterIndex}-${itemIndex}`,
    label,
    description: cluster.name,
    group: cluster.group,
    icon: cluster.icon,
    short: "по запросу",
    end,
  }))
);

const services: Action[] = [...popular, ...clusterServices];

const fallbackPhoto =
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80";

interface ServiceListing {
  id: string;
  ownerId: string | null;
  title: string;
  price: string;
  priceValue: number | null;
  city: string;
  category: string;
  description: string;
  photos: string[];
  image: string;
  unit: string;
  features: string[];
}

function plural(count: number, one: string, few: string, many: string) {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
  return many;
}

interface ServiceSearchProps {
  onOpenCabinet?: () => void;
  onOpenNotifications?: () => void;
  onOpenChat?: (payload: ChatTarget) => void;
}

function ServiceSearch({
  onOpenCabinet,
  onOpenNotifications,
  onOpenChat,
}: ServiceSearchProps = {}) {
  const { photo: profilePhoto, initial: profileInitial } = useProfileAvatar();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<ServiceFilterState>({
    ...defaultFilters,
    district: defaultLocation,
  });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { selected: selectedId, initialPhoto, openListing, closeListing } = useListingSelection<string>();
  const [tariffOpen, setTariffOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [serviceListings, setServiceListings] = useState<ServiceListing[]>([]);
  const { user } = useAuth();

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const client = supabase;
    let cancelled = false;
    const load = async () => {
      const { data, error } = await client
        .from("listings")
        .select("*")
        .eq("kind", "service")
        .order("created_at", { ascending: false });
      if (cancelled || error || !data) return;
      setServiceListings(
        (data as ListingRow[]).map((row) => {
          const details = (row.details ?? {}) as Record<string, unknown>;
          const photos = (row.photos ?? []).filter(Boolean);
          const features = Array.isArray(details.features)
            ? (details.features as string[])
            : [];
          return {
            id: row.id,
            ownerId: row.owner_id,
            title: row.title,
            price: row.price
              ? `€${row.price.toLocaleString("ru-RU")}`
              : "Цена по договорённости",
            priceValue: row.price,
            city: locationLabel(row.city),
            category: (details.category as string) ?? "",
            description: row.description ?? "",
            photos,
            image: photos[0] ?? fallbackPhoto,
            unit: (details.unit as string) ?? "",
            features,
          } satisfies ServiceListing;
        })
      );
    };
    void load();
    const channel = client
      .channel("search-service-listings")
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

  const updateFilters = (patch: Partial<ServiceFilterState>) =>
    setFilters((prev) => ({ ...prev, ...patch }));

  const changeLocation = (value: string) => {
    updateFilters({ district: value });
  };

  const selected = serviceListings.find((item) => item.id === selectedId);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const districtLabel =
      filters.district === "all" ? null : locationLabel(filters.district);

    return serviceListings.filter((item) => {
      if (districtLabel && item.city !== districtLabel) return false;
      if (filters.minPrice && (item.priceValue ?? 0) < filters.minPrice) {
        return false;
      }
      if (filters.maxPrice && (item.priceValue ?? 0) > filters.maxPrice) {
        return false;
      }
      if (filters.tag !== "all" && !item.features.includes(filters.tag)) {
        return false;
      }
      if (!normalized) return true;
      return `${item.title} ${citySearchText(item.city)} ${item.category} ${item.description}`
        .toLowerCase()
        .includes(normalized);
    });
  }, [serviceListings, query, filters]);

  const activeCount = countActiveFilters(filters);
  const activeFilters = activeCount > 0;

  const resetFilters = () => {
    setQuery("");
    setFilters(defaultFilters);
  };

  return (
    <div className="mx-auto w-full max-w-xl px-4 md:max-w-3xl lg:max-w-5xl xl:max-w-6xl py-8 md:py-10">
      <header className="flex items-center justify-between gap-2">
        <BrandLogo />
        <div className="flex items-center gap-1.5 sm:gap-2">
          <LanguageSelect compact />
          <LocationSelect value={filters.district} onChange={changeLocation} />
          <button
            type="button"
            onClick={() => setTariffOpen(true)}
            className="hidden h-8 items-center gap-1.5 rounded-full border border-[#cfe0d5] bg-[#e6efe9] px-3 text-[12.5px] font-bold text-[#1f4d36] min-[420px]:inline-flex"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Тариф
          </button>
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label="Уведомления"
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-input bg-background"
          >
            <Bell className="h-[17px] w-[17px]" />
            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-rose-600 ring-2 ring-background" />
          </button>
          <button
            type="button"
            onClick={onOpenCabinet}
            aria-label="Открыть личный кабинет"
            className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#e0bba7] bg-[#e9c9b6] text-xs font-bold text-[#6b3f2a] transition hover:brightness-95"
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
        </div>
      </header>

      <div className="mt-8">
        <h1 className="text-[26px] font-bold leading-tight tracking-tight min-[360px]:text-3xl md:text-4xl">Найдите исполнителя</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Проверенные специалисты рядом с вами
        </p>
      </div>

      <div className="mt-5 md:max-w-2xl">
        <ActionSearchBar
          actions={services}
          query={query}
          onQueryChange={setQuery}
          label="Поиск услуги"
          placeholder="Сантехник, клининг, трансфер, аренда…"
          emptyText="Такой услуги пока нет"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <AppleSelect
          ariaLabel="Район"
          title="Локация"
          value={filters.district}
          options={districts}
          onChange={(value) => updateFilters({ district: value })}
        />

        <PriceSelect
          min={filters.minPrice}
          max={filters.maxPrice}
          presets={prices}
          onChange={(patch) => updateFilters(patch)}
        />

        <button
          type="button"
          onClick={() => setFiltersOpen(true)}
          aria-expanded={filtersOpen}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-input bg-background px-2.5 text-sm font-medium"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden
          >
            <path d="M4 6h16M7 12h10M10 18h4" />
          </svg>
          Фильтры
          {activeCount > 0 && (
            <span className="grid h-[17px] min-w-[17px] place-items-center rounded-full bg-[#1f4d36] px-1 text-[10px] font-bold text-white">
              {activeCount}
            </span>
          )}
        </button>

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
        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-y-4">
          {filtered.map((item) => (
            <ServiceCard
              key={item.id}
              imageUrl={item.image}
              photos={item.photos}
              service={item.title}
              person={item.category || "Частный специалист"}
              meta={item.city}
              price={item.price}
              rating=""
              themeColor="150 42% 26%"
              tags={[item.category, item.unit].filter(Boolean) as string[]}
              onOpen={photo => openListing(item.id, photo)}
            />
          ))}
        </div>
      ) : (
        <div className="col-span-2 flex flex-col items-center rounded-xl border border-dashed px-4 py-12 text-center">
          <SearchX className="h-6 w-6 text-muted-foreground" />
          <div className="mt-3 text-sm font-semibold">
            {serviceListings.length === 0
              ? "Пока нет исполнителей"
              : "Ничего не нашлось"}
          </div>
          <div className="mt-1 text-sm text-muted-foreground">
            {serviceListings.length === 0
              ? "Как только исполнители зарегистрируются, они появятся здесь. Выложите услугу в кабинете — и вас найдут."
              : "Попробуйте изменить запрос, район или цену"}
          </div>
          {serviceListings.length > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-lg border bg-background px-3 py-2 text-sm"
            >
              Сбросить фильтры
            </button>
          )}
        </div>
      )}

      {selected && (
        <ListingOverlay title={selected.title} onClose={closeListing}>
          <GoodsDetail
            item={{
              id: selected.id,
              ownerId: selected.ownerId,
              kind: "service",
              title: selected.title,
              price: selected.price,
              city: selected.city,
              category: selected.category,
              description: selected.description,
              photos: selected.photos,
              image: selected.image,
              unit: selected.unit,
            }}
            index={0}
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
                onOpenChat?.({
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

      <TariffScreen open={tariffOpen} onClose={() => setTariffOpen(false)} />

      <ServiceFilters
        open={filtersOpen}
        filters={filters}
        resultCount={filtered.length}
        onChange={updateFilters}
        onReset={() => setFilters(defaultFilters)}
        onClose={() => setFiltersOpen(false)}
      />
    </div>
  );
}

export { ServiceSearch };
