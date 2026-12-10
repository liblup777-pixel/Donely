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

export const providers: Provider[] = [
  {
    id: "ivan",
    name: "Иван Петров",
    service: "Сантехник",
    district: "limassol",
    verified: true,
    gender: "male",
    format: "individual",
    tags: ["santehnika"],
    price: 25,
    unit: "за выезд",
    rating: 4.9,
    reviewsCount: 128,
    distance: 1.2,
    metro: "Гермасойя",
    phone: "+7 999 123-45-67",
    imageUrl:
      "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=900&q=80",
    themeColor: "210 60% 28%",
    description:
      "Частный мастер с 8-летним опытом. Приезжаю со своим инструментом, работаю по договору, даю гарантию 6 месяцев на все работы.",
    includes: [
      { name: "Устранение протечки", price: 25 },
      { name: "Замена смесителя", price: 30 },
      { name: "Установка унитаза", price: 60 },
      { name: "Диагностика и консультация", price: 0 },
    ],
    market: { min: 20, avg: 30, max: 45 },
    reviews: [
      {
        name: "Анна К.",
        date: "12 ноября",
        rating: 5,
        text: "Приехал в день заказа, поменял смеситель за полчаса. Аккуратно, без грязи, цена как договорились.",
      },
      {
        name: "Игорь М.",
        date: "3 ноября",
        rating: 5,
        text: "Разобрался с протечкой, которую до него не смогли найти. Рекомендую.",
      },
    ],
  },
  {
    id: "elena",
    name: "Елена Морозова",
    service: "Мастер маникюра",
    district: "limassol",
    verified: true,
    gender: "female",
    format: "individual",
    tags: ["krasota"],
    price: 20,
    unit: "за услугу",
    rating: 4.9,
    reviewsCount: 210,
    distance: 0.8,
    metro: "Агиос Афанасиос",
    phone: "+7 999 234-56-78",
    imageUrl:
      "https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=900&q=80",
    themeColor: "330 55% 30%",
    description:
      "Маникюр с выездом на дом. Стерильные инструменты, материалы премиум-класса, работаю аккуратно и без спешки.",
    includes: [
      { name: "Маникюр + покрытие гель-лак", price: 35 },
      { name: "Аппаратный маникюр", price: 25 },
      { name: "Снятие покрытия", price: 10 },
      { name: "Дизайн (за ноготь)", price: 5 },
    ],
    market: { min: 15, avg: 25, max: 40 },
    reviews: [
      {
        name: "Мария С.",
        date: "18 ноября",
        rating: 5,
        text: "Елена приехала со всем своим, сделала красиво и быстро. Держится уже третью неделю.",
      },
      {
        name: "Ольга В.",
        date: "9 ноября",
        rating: 5,
        text: "Очень аккуратно и приятно в общении. Теперь только к ней.",
      },
    ],
  },
  {
    id: "maria",
    name: "Мария Соколова",
    service: "Репетитор",
    district: "paphos",
    verified: true,
    gender: "female",
    format: "group",
    tags: ["obuchenie"],
    price: 35,
    unit: "за час",
    rating: 4.8,
    reviewsCount: 94,
    distance: 2.4,
    metro: "Като Пафос",
    phone: "+7 999 345-67-89",
    online: true,
    imageUrl:
      "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=900&q=80",
    themeColor: "200 55% 28%",
    description:
      "Преподаю математику и физику для 8–11 классов. Готовлю к ОГЭ и ЕГЭ, объясняю спокойно и по шагам, даю домашние задания с проверкой.",
    includes: [
      { name: "Подготовка к ЕГЭ", price: 35 },
      { name: "Подготовка к ОГЭ", price: 30 },
      { name: "Разбор школьной программы", price: 30 },
      { name: "Первое занятие (30 мин)", price: 0 },
    ],
    market: { min: 25, avg: 30, max: 50 },
    reviews: [
      {
        name: "Светлана П.",
        date: "20 ноября",
        rating: 5,
        text: "Дочь подтянула математику за два месяца. Мария объясняет понятно и терпеливо.",
      },
      {
        name: "Андрей Т.",
        date: "2 ноября",
        rating: 4,
        text: "Хороший репетитор, но иногда переносит занятия. Результат есть.",
      },
    ],
  },
  {
    id: "sergey",
    name: "Сергей Волков",
    service: "Мастер на час",
    district: "limassol",
    gender: "male",
    format: "individual",
    tags: ["mebel", "elektrika"],
    price: 15,
    unit: "за час",
    rating: 4.6,
    reviewsCount: 54,
    distance: 2,
    metro: "Меса Гитония",
    phone: "+7 999 456-78-90",
    imageUrl:
      "https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=900&q=80",
    themeColor: "85 45% 25%",
    description:
      "Мелкий ремонт и бытовые задачи: полки, карнизы, мебель, розетки. Приезжаю со своим инструментом, работаю быстро и чисто.",
    includes: [
      { name: "Повесить полку или карниз", price: 15 },
      { name: "Собрать мебель", price: 20 },
      { name: "Заменить розетку", price: 10 },
      { name: "Выезд и оценка", price: 0 },
    ],
    market: { min: 15, avg: 20, max: 30 },
    reviews: [
      {
        name: "Дарья Л.",
        date: "15 ноября",
        rating: 5,
        text: "Собрал шкаф и повесил две полки за один визит. Быстро и без лишних разговоров.",
      },
      {
        name: "Павел Н.",
        date: "28 октября",
        rating: 4,
        text: "Всё сделал, но приехал на 20 минут позже. По работе вопросов нет.",
      },
    ],
  },
  {
    id: "alexey",
    name: "Алексей Ким",
    service: "Электрик",
    district: "larnaca",
    gender: "male",
    format: "individual",
    tags: ["elektrika"],
    price: 30,
    unit: "за выезд",
    rating: 4.7,
    reviewsCount: 76,
    distance: 3.1,
    metro: "Финикудес",
    phone: "+7 999 567-89-01",
    imageUrl:
      "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=900&q=80",
    themeColor: "35 70% 28%",
    description:
      "Электромонтаж любой сложности: от замены розетки до разводки в квартире. Допуск и опыт 12 лет, работаю с гарантией.",
    includes: [
      { name: "Поиск и устранение неисправности", price: 30 },
      { name: "Замена автомата", price: 20 },
      { name: "Монтаж люстры", price: 15 },
      { name: "Разводка электрики (за точку)", price: 25 },
    ],
    market: { min: 25, avg: 30, max: 55 },
    reviews: [
      {
        name: "Роман Б.",
        date: "17 ноября",
        rating: 5,
        text: "Нашёл короткое замыкание за 20 минут. Всё объяснил и показал.",
      },
      {
        name: "Екатерина Ж.",
        date: "5 ноября",
        rating: 4,
        text: "Работой довольна, приехал в оговорённое время. Цена чуть выше ожидаемой.",
      },
    ],
  },
  {
    id: "anna",
    name: "Анна Лебедева",
    service: "Клининг",
    district: "limassol",
    verified: true,
    gender: "female",
    format: "group",
    tags: ["uborka"],
    price: 40,
    unit: "за уборку",
    rating: 5,
    reviewsCount: 41,
    distance: 1.8,
    metro: "Гермасойя",
    phone: "+7 999 678-90-12",
    imageUrl:
      "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=80",
    themeColor: "150 50% 25%",
    description:
      "Генеральная и поддерживающая уборка. Приезжаю со своими средствами и техникой, работаю по чек-листу, фотоотчёт после уборки.",
    includes: [
      { name: "Поддерживающая уборка", price: 40 },
      { name: "Генеральная уборка", price: 90 },
      { name: "Уборка после ремонта", price: 115 },
      { name: "Мытьё окон (за створку)", price: 10 },
    ],
    market: { min: 35, avg: 45, max: 75 },
    reviews: [
      {
        name: "Ирина К.",
        date: "19 ноября",
        rating: 5,
        text: "Квартира блестит. Приехала вовремя, всё сделала по списку, ещё и фото прислала.",
      },
      {
        name: "Максим Д.",
        date: "7 ноября",
        rating: 5,
        text: "Заказывал генеральную перед переездом. Результат отличный.",
      },
    ],
  },
  {
    id: "dmitry",
    name: "Дмитрий Орлов",
    service: "Веб-дизайнер",
    district: "nicosia",
    verified: true,
    gender: "male",
    format: "individual",
    tags: ["dizayn"],
    price: 85,
    unit: "за проект",
    rating: 4.9,
    reviewsCount: 63,
    distance: 4.2,
    metro: "Энгоми",
    phone: "+7 999 789-01-23",
    online: true,
    imageUrl:
      "https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=900&q=80",
    themeColor: "265 50% 30%",
    description:
      "Дизайн лендингов и небольших сайтов. Работаю удалённо: бриф, прототип, макет в Figma, правки и передача разработчику.",
    includes: [
      { name: "Лендинг (до 6 экранов)", price: 85 },
      { name: "Многостраничный сайт", price: 200 },
      { name: "Редизайн существующего сайта", price: 115 },
      { name: "Консультация (30 мин)", price: 0 },
    ],
    market: { min: 65, avg: 110, max: 200 },
    reviews: [
      {
        name: "Никита С.",
        date: "21 ноября",
        rating: 5,
        text: "Сделал макет лендинга за неделю, попал в стиль с первого раза. Приятно работать.",
      },
      {
        name: "Вера А.",
        date: "10 ноября",
        rating: 5,
        text: "Понятный процесс, аккуратные исходники, помог с передачей разработчику.",
      },
    ],
  },
  {
    id: "olga",
    name: "Ольга Никитина",
    service: "Психолог",
    district: "kyrenia",
    gender: "female",
    format: "individual",
    tags: ["psihologiya"],
    price: 60,
    unit: "за сессию",
    rating: 4.9,
    reviewsCount: 88,
    distance: 3.4,
    metro: "Кирения, центр",
    phone: "+7 999 890-12-34",
    online: true,
    imageUrl:
      "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=900&q=80",
    themeColor: "345 50% 28%",
    description:
      "Психолог, работаю с тревогой, выгоранием и отношениями. Онлайн-сессии по 50 минут, бережно и без оценок.",
    includes: [
      { name: "Индивидуальная сессия (50 мин)", price: 60 },
      { name: "Первая консультация (30 мин)", price: 0 },
      { name: "Пакет из 5 сессий", price: 265 },
    ],
    market: { min: 40, avg: 55, max: 85 },
    reviews: [
      {
        name: "Клиент (анонимно)",
        date: "22 ноября",
        rating: 5,
        text: "Очень бережный и внимательный специалист. Помогла разобраться с тревогой.",
      },
      {
        name: "Клиент (анонимно)",
        date: "11 ноября",
        rating: 5,
        text: "Комфортно с первой сессии, чувствуется опыт.",
      },
    ],
  },
];
