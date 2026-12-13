import { findCity } from "@/lib/locations";
import type { DetailReview } from "@/components/ui/listing-sections";

/* Mock insights for real-estate and auto listings on Cyprus:
   coordinates, area facts, market prices and seller reviews. */

export interface ListingLike {
  badge: string;
  price: string;
  name: string;
  meta: string;
  tags: string[];
}

/** Mock "you are here" point: Limassol centre. */
export const cyprusUserCoords: [number, number] = [34.6786, 33.0413];
export const cyprusUserLabel = "Лимассол, центр";

interface Place {
  coords: [number, number];
  sea: string;
  near: string;
}

const places: Record<string, Place> = {
  "Лимассол · Гермасойя": { coords: [34.7085, 33.0952], sea: "600 м", near: "школы, супермаркет, набережная" },
  "Пафос · Хлорака": { coords: [34.7925, 32.4136], sea: "1,2 км", near: "гавань Пафоса, рестораны" },
  "Никосия · центр": { coords: [35.1725, 33.3617], sea: "45 км", near: "университет, офисы, кафе" },
  "Ларнака · Финикудес": { coords: [34.9131, 33.6386], sea: "200 м", near: "пляж Финикудес, променад" },
  "Никосия · Энгоми": { coords: [35.1606, 33.3297], sea: "45 км", near: "школы, парк, торговый центр" },
  "Ларнака · центр": { coords: [34.9167, 33.6297], sea: "500 м", near: "церковь Св. Лазаря, рынок" },
  "Лимассол · аэропорт": { coords: [34.6823, 33.0464], sea: "300 м", near: "трансфер в аэропорт Ларнаки" },
  "Пафос · центр": { coords: [34.7754, 32.4245], sea: "800 м", near: "старый город, гавань" },
  "Айя-Напа": { coords: [34.9887, 34.0012], sea: "400 м", near: "пляж Нисси, центр" },
  "Протарас": { coords: [35.0125, 34.0583], sea: "300 м", near: "Фиг-Три-Бэй, набережная" },
};

const airports: Record<string, number> = {
  Лимассол: 60, Пафос: 15, Никосия: 50, Ларнака: 5, "Айя-Напа": 45, Протарас: 55,
};

const resorts: Record<string, [number, number]> = {
  "Айя-Напа": [34.9887, 34.0012],
  Протарас: [35.0125, 34.0583],
};

function distanceKm([lat1, lon1]: [number, number], [lat2, lon2]: [number, number]) {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes} мин`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} ч ${m} мин` : `${h} ч`;
}

export function formatEuro(value: number) {
  return `€${Math.round(value).toLocaleString("ru-RU")}`;
}

/** Listing price relative to the area average, per card position. */
const marketFactors = [1.14, 0.93, 1.08, 1.02];
const sellerScores: Array<[number, number]> = [
  [4.8, 37],
  [4.9, 52],
  [4.7, 18],
  [4.6, 24],
];

const estateReviews: DetailReview[] = [
  { name: "Мария Кузнецова", date: "28 ноября", rating: 5, text: "Заселились через два дня после просмотра, всё как на фото. Агент на связи, договор прозрачный." },
  { name: "Олег Смирнов", date: "15 ноября", rating: 4, text: "Хороший район, тихо, до моря пешком. Кондиционер был старый — хозяин заменил по просьбе." },
  { name: "Анна Литвинова", date: "2 ноября", rating: 5, text: "Помогли с документами и открытием счёта для оплаты. Рекомендую." },
  { name: "Павел Орлов", date: "21 октября", rating: 5, text: "Быстро организовали показ, ответили на все вопросы по налогам и коммуналке." },
];

const autoReviews: DetailReview[] = [
  { name: "Дмитрий Волков", date: "30 ноября", rating: 5, text: "Машину подали прямо в аэропорт, чистая, полный бак. Депозит вернули в тот же день." },
  { name: "Екатерина Павлова", date: "18 ноября", rating: 5, text: "Всё честно, без скрытых доплат. Страховка полная, документы на английском и русском." },
  { name: "Игорь Никитин", date: "6 ноября", rating: 4, text: "Выдача задержалась минут на 20, но дали скидку. В остальном отлично." },
  { name: "Светлана Белова", date: "24 октября", rating: 5, text: "Брали на неделю, по пути ни одной проблемы. Возврат за 5 минут." },
];

export function listingInsights(listing: ListingLike, isEstate: boolean, index: number) {
  const [city, area] = listing.meta.split(" · ");
  const location = findCity(city);
  const cityCenter = Boolean(location && !places[listing.meta]);
  const place = places[listing.meta] ?? {
    coords: location?.coords ?? resorts[city] ?? cyprusUserCoords,
    sea: "—",
    near: "центр города",
  };

  const isRent = listing.badge === "Аренда";
  const price = Number(listing.price.split("/")[0].replace(/\D/g, ""));
  const factor = marketFactors[index % marketFactors.length];
  const avg = Math.round((price * factor) / (price > 1000 ? 50 : 1)) * (price > 1000 ? 50 : 1);
  const market = { min: Math.round(avg * 0.6), avg, max: Math.round(avg * 1.55) };

  const km = distanceKm(cyprusUserCoords, place.coords);
  const roadKm = Math.max(1, Math.round(km * 1.25));
  const minutes = Math.max(5, Math.round((roadKm / 55) * 60 / 5) * 5);

  const areaTag = listing.tags.find((tag) => tag.includes("м²"));
  const sqm = areaTag ? Number(areaTag.replace(/\D/g, "")) : null;

  const unit = isRent
    ? isEstate
      ? "в месяц, коммунальные отдельно"
      : "за день, страховка включена"
    : isEstate
      ? "цена продажи, без комиссии"
      : "цена продажи, торг возможен";

  const areaRows: Array<[string, string]> = isEstate
    ? [
        ["Район", area ?? city],
        ["Город", city],
        ["До моря", place.sea],
        ["Рядом", place.near],
        ...(sqm ? ([["Цена за м²", `${formatEuro(price / sqm)}${isRent ? " / мес" : ""}`]] as Array<[string, string]>) : []),
      ]
    : [
        [isRent ? "Место выдачи" : "Осмотр", listing.meta],
        ...(airports[city] ? [["До аэропорта", `${airports[city]} км`] as [string, string]] : []),
        [isRent ? "Доставка" : "Тест-драйв", isRent ? "бесплатно по городу" : "по записи"],
        ["Рядом", place.near],
      ];

  const pool = isEstate ? estateReviews : autoReviews;
  const reviews = [0, 1, 2].map((k) => pool[(index + k) % pool.length]);
  const [rating, reviewsCount] = sellerScores[index % sellerScores.length];

  return {
    coords: place.coords,
    price,
    market,
    unit,
    marketHint: isEstate ? "по похожим объектам в районе" : "по похожим авто",
    areaRows,
    cityCenter,
    mapLabel: cityCenter ? "Центр города" : `${roadKm.toLocaleString("ru-RU")} км · ~${formatDuration(minutes)} на машине`,
    routeUrl: cityCenter
      ? `https://www.google.com/maps/dir/?api=1&destination=${place.coords.join(",")}`
      : `https://www.google.com/maps/dir/?api=1&origin=${cyprusUserCoords.join(",")}&destination=${place.coords.join(",")}`,
    reviews,
    rating,
    reviewsCount,
  };
}
