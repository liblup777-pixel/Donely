export interface ProviderReview {
  name: string;
  date: string;
  rating: number;
  text: string;
}

export interface ProviderItem {
  name: string;
  price: number;
}

export interface Provider {
  id: string;
  name: string;
  service: string;
  district: string;
  gender: "male" | "female";
  format: "individual" | "group";
  tags: string[];
  price: number;
  unit: string;
  rating: number;
  reviewsCount: number;
  distance: number;
  metro: string;
  phone: string;
  online?: boolean;
  verified?: boolean;
  imageUrl: string;
  themeColor: string;
  description: string;
  includes: ProviderItem[];
  market: { min: number; avg: number; max: number };
  reviews: ProviderReview[];
}

export const districts = [
  { value: "all", label: "Вся локация" },
  { value: "limassol", label: "Лимассол" },
  { value: "paphos", label: "Пафос" },
  { value: "larnaca", label: "Ларнака" },
  { value: "nicosia", label: "Никосия" },
  { value: "kyrenia", label: "Кирения" },
  { value: "famagusta", label: "Фамагуста" },
  { value: "istanbul", label: "Стамбул" },
  { value: "antalya", label: "Анталия" },
];

export const prices = [
  { value: "", label: "Любая цена" },
  { value: "25", label: "До €25" },
  { value: "50", label: "До €50" },
  { value: "100", label: "До €100" },
  { value: "200", label: "До €200" },
];

export function districtLabel(value: string) {
  return districts.find((item) => item.value === value)?.label ?? value;
}

export function formatMoney(value: number) {
  return `€${value.toLocaleString("ru-RU")}`;
}

/** Текущее местоположение заказчика (Лимассол, Гермасойя). */
export const customerCoords: [number, number] = [34.7085, 33.0952];

/** Координаты исполнителей для карты. */
export const providerCoords: Record<string, [number, number]> = {
  ivan: [34.7095, 33.1005],
  elena: [34.6985, 33.0865],
  maria: [34.7595, 32.4285],
  sergey: [34.6965, 33.0715],
  alexey: [34.9185, 33.6325],
  anna: [34.7125, 33.1085],
  dmitry: [35.1585, 33.3325],
  olga: [35.3405, 33.3195],
};

export const providers: Provider[] = [];

