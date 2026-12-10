export interface LocationRegion {
  id: string;
  label: string;
  cities: Array<{ value: string; label: string }>;
}

export const regions: LocationRegion[] = [
  {
    id: "turkey",
    label: "Турция",
    cities: [
      { value: "istanbul", label: "Стамбул" },
      { value: "antalya", label: "Анталия" },
    ],
  },
  {
    id: "north-cyprus",
    label: "Северный Кипр",
    cities: [
      { value: "kyrenia", label: "Кирения" },
      { value: "famagusta", label: "Фамагуста" },
      { value: "nicosia", label: "Никосия" },
    ],
  },
  {
    id: "south-cyprus",
    label: "Южный Кипр",
    cities: [
      { value: "limassol", label: "Лимассол" },
      { value: "paphos", label: "Пафос" },
      { value: "larnaca", label: "Ларнака" },
    ],
  },
];

export const defaultLocation = "limassol";

export function locationLabel(value: string) {
  for (const region of regions) {
    const city = region.cities.find((item) => item.value === value);
    if (city) return city.label;
  }
  return "Лимассол";
}

export function regionForLocation(value: string) {
  return regions.find((region) => region.cities.some((city) => city.value === value));
}
