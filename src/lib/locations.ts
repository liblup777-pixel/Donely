interface City {
  value: string;
  label: string;
  coords: [number, number];
  aliases?: string[];
}

export interface LocationRegion {
  id: string;
  label: string;
  cities: City[];
}

export const regions: LocationRegion[] = [
  {
    id: "turkey",
    label: "Турция",
    // City centers: GeoNames TR, CC BY 4.0 (https://www.geonames.org/).
    cities: [
      { value: "istanbul", label: "Стамбул", coords: [41.0082, 28.9784] },
      { value: "antalya", label: "Анталия", coords: [36.8969, 30.7133] },
      { value: "adana", label: "Адана", coords: [36.98615, 35.32531] },
      { value: "alanya", label: "Аланья", coords: [36.54375, 31.99982], aliases: ["Алания"] },
      { value: "ankara", label: "Анкара", coords: [39.91987, 32.85427] },
      { value: "belek", label: "Белек", coords: [36.8631, 31.06541] },
      { value: "bodrum", label: "Бодрум", coords: [37.03833, 27.42917] },
      { value: "bursa", label: "Бурса", coords: [40.19559, 29.06013] },
      { value: "gaziantep", label: "Газиантеп", coords: [37.05944, 37.3825] },
      { value: "dalaman", label: "Даламан", coords: [36.76591, 28.8028] },
      { value: "denizli", label: "Денизли", coords: [37.77417, 29.0875] },
      { value: "didim", label: "Дидим", coords: [37.38496, 27.25643] },
      { value: "izmir", label: "Измир", coords: [38.41273, 27.13838], aliases: ["İzmir"] },
      { value: "izmit", label: "Измит", coords: [40.76499, 29.92928], aliases: ["İzmit"] },
      { value: "kayseri", label: "Кайсери", coords: [38.73222, 35.48528] },
      { value: "kas", label: "Каш", coords: [36.20176, 29.63766], aliases: ["Kaş"] },
      { value: "kemer", label: "Кемер", coords: [36.59778, 30.56056] },
      { value: "konya", label: "Конья", coords: [37.87135, 32.48464] },
      { value: "kusadasi", label: "Кушадасы", coords: [37.86014, 27.25713], aliases: ["Kuşadası"] },
      { value: "manavgat", label: "Манавгат", coords: [36.78672, 31.44086] },
      { value: "marmaris", label: "Мармарис", coords: [36.855, 28.27417] },
      { value: "mersin", label: "Мерсин", coords: [36.81196, 34.63886] },
      { value: "mugla", label: "Мугла", coords: [37.21807, 28.3665], aliases: ["Muğla"] },
      { value: "samsun", label: "Самсун", coords: [41.27976, 36.3361] },
      { value: "side", label: "Сиде", coords: [36.76667, 31.38889] },
      { value: "trabzon", label: "Трабзон", coords: [41.005, 39.72694] },
      { value: "fethiye", label: "Фетхие", coords: [36.64038, 29.12758] },
      { value: "cesme", label: "Чешме", coords: [38.32614, 26.30574], aliases: ["Çeşme"] },
      { value: "eskisehir", label: "Эскишехир", coords: [39.77667, 30.52056], aliases: ["Eskişehir"] },
      { value: "yalova", label: "Ялова", coords: [40.65501, 29.27693] },
    ],
  },
  {
    id: "north-cyprus",
    label: "Северный Кипр",
    cities: [
      { value: "iskele", label: "Искеле", coords: [35.28628, 33.89167], aliases: ["İskele"] },
      { value: "alsancak", label: "Алсанджак", coords: [35.34139, 33.19593] },
      {
        value: "kyrenia",
        label: "Гирне (Кирения)",
        coords: [35.336341, 33.317291],
        aliases: ["Гирне", "Кирения", "Girne"],
      },
      { value: "famagusta", label: "Фамагуста", coords: [35.125, 33.95] },
      { value: "nicosia", label: "Никосия", coords: [35.1725, 33.3617] },
    ],
  },
  {
    id: "south-cyprus",
    label: "Южный Кипр",
    cities: [
      { value: "limassol", label: "Лимассол", coords: [34.6823, 33.0464] },
      { value: "paphos", label: "Пафос", coords: [34.7754, 32.4245] },
      { value: "larnaca", label: "Ларнака", coords: [34.9167, 33.6297] },
    ],
  },
];

export const defaultLocation = "limassol";

export const cities = regions.flatMap(region => region.cities);

const cityIndex = new Map<string, City>();
for (const city of cities) {
  for (const name of [city.value, city.label, ...(city.aliases ?? [])]) {
    cityIndex.set(name.toLowerCase(), city);
  }
}

export function findCity(value: string) {
  return cityIndex.get(value.trim().toLowerCase());
}

export function locationLabel(value: string) {
  return findCity(value)?.label ?? value;
}

export function citySearchText(value: string) {
  const city = findCity(value);
  return city ? [city.label, city.value, ...(city.aliases ?? [])].join(" ") : value;
}

export function regionForLocation(value: string) {
  return regions.find((region) => region.cities.some((city) => city.value === value));
}
