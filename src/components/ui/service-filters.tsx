"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";

export interface ServiceFilterState {
  district: string;
  minPrice: number | null;
  maxPrice: number | null;
  tag: string;
  gender: "all" | "male" | "female";
  format: "all" | "individual" | "group";
  minRating: number | null;
}

export const defaultFilters: ServiceFilterState = {
  district: "all",
  minPrice: null,
  maxPrice: null,
  tag: "all",
  gender: "all",
  format: "all",
  minRating: null,
};

const priceRanges = [
  { min: null, max: null, label: "Любая" },
  { min: null, max: 1500, label: "до 1 500 ₽" },
  { min: 1500, max: 2500, label: "1 500–2 500 ₽" },
  { min: 2500, max: 4000, label: "2 500–4 000 ₽" },
  { min: 4000, max: null, label: "от 4 000 ₽" },
];

const districts = [
  { value: "all", label: "Все районы" },
  { value: "hamovniki", label: "Хамовники" },
  { value: "arbat", label: "Арбат" },
  { value: "presnya", label: "Пресня" },
  { value: "zamoskvorechye", label: "Замоскворечье" },
  { value: "basmanny", label: "Басманный" },
];

const serviceTags = [
  { value: "all", label: "Все услуги" },
  { value: "santehnika", label: "Сантехника" },
  { value: "elektrika", label: "Электрика" },
  { value: "uborka", label: "Уборка" },
  { value: "krasota", label: "Красота" },
  { value: "obuchenie", label: "Обучение" },
  { value: "mebel", label: "Ремонт мебели" },
  { value: "dizayn", label: "Дизайн" },
  { value: "psihologiya", label: "Психология" },
];

const genders = [
  { value: "all", label: "Любой" },
  { value: "male", label: "Мужчина" },
  { value: "female", label: "Женщина" },
];

const formats = [
  { value: "all", label: "Любой" },
  { value: "individual", label: "Индивидуально" },
  { value: "group", label: "Группа" },
];

const ratings = [
  { value: null, label: "Любой" },
  { value: 4.5, label: "4.5 и выше" },
  { value: 4.7, label: "4.7 и выше" },
  { value: 4.9, label: "4.9 и выше" },
];

export function countActiveFilters(filters: ServiceFilterState) {
  let count = 0;
  if (filters.district !== "all") count++;
  if (filters.minPrice !== null || filters.maxPrice !== null) count++;
  if (filters.tag !== "all") count++;
  if (filters.gender !== "all") count++;
  if (filters.format !== "all") count++;
  if (filters.minRating !== null) count++;
  return count;
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "h-8 rounded-full border px-2.5 text-xs font-semibold transition",
        active
          ? "border-[#1f4d36] bg-[#1f4d36] text-white"
          : "border-[#dcd9d3] bg-white text-[#4b4842]"
      )}
    >
      {children}
    </button>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border-b border-[#eceae4] py-3 last:border-b-0">
      <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#8a877f]">
        {title}
      </h4>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

interface ServiceFiltersProps {
  open: boolean;
  filters: ServiceFilterState;
  resultCount: number;
  onChange: (patch: Partial<ServiceFilterState>) => void;
  onReset: () => void;
  onClose: () => void;
}

export function ServiceFilters({
  open,
  filters,
  resultCount,
  onChange,
  onReset,
  onClose,
}: ServiceFiltersProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[78] flex items-end justify-center bg-black/45 p-3 sm:items-center"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[600px] w-full max-w-[520px] flex-col overflow-hidden rounded-[22px] bg-[#f7f6f2] shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-[#eceae4] bg-white px-4 py-3.5">
          <b className="text-base tracking-tight">Фильтры</b>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="flex h-[30px] w-[30px] items-center justify-center rounded-full border border-[#e6e4df] bg-white text-[#6b6861]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto px-4">
          <Group title="Стоимость">
            {priceRanges.map((range) => (
              <Chip
                key={range.label}
                active={
                  filters.minPrice === range.min && filters.maxPrice === range.max
                }
                onClick={() =>
                  onChange({ minPrice: range.min, maxPrice: range.max })
                }
              >
                {range.label}
              </Chip>
            ))}
          </Group>

          <Group title="Локация">
            {districts.map((district) => (
              <Chip
                key={district.value}
                active={filters.district === district.value}
                onClick={() => onChange({ district: district.value })}
              >
                {district.label}
              </Chip>
            ))}
          </Group>

          <Group title="Конкретика услуги">
            {serviceTags.map((tag) => (
              <Chip
                key={tag.value}
                active={filters.tag === tag.value}
                onClick={() => onChange({ tag: tag.value })}
              >
                {tag.label}
              </Chip>
            ))}
          </Group>

          <Group title="Пол исполнителя">
            {genders.map((gender) => (
              <Chip
                key={gender.value}
                active={filters.gender === gender.value}
                onClick={() =>
                  onChange({
                    gender: gender.value as ServiceFilterState["gender"],
                  })
                }
              >
                {gender.label}
              </Chip>
            ))}
          </Group>

          <Group title="Формат работы">
            {formats.map((format) => (
              <Chip
                key={format.value}
                active={filters.format === format.value}
                onClick={() =>
                  onChange({
                    format: format.value as ServiceFilterState["format"],
                  })
                }
              >
                {format.label}
              </Chip>
            ))}
          </Group>

          <Group title="Рейтинг">
            {ratings.map((rating) => (
              <Chip
                key={rating.label}
                active={filters.minRating === rating.value}
                onClick={() => onChange({ minRating: rating.value })}
              >
                {rating.label}
              </Chip>
            ))}
          </Group>
        </div>

        <div className="flex gap-2 border-t border-[#eceae4] bg-white px-4 py-3">
          <button
            type="button"
            onClick={onReset}
            className="h-[42px] rounded-xl border border-[#dcd9d3] bg-white px-4 text-[13px] font-semibold"
          >
            Сбросить
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-[42px] flex-1 rounded-xl bg-[#1f4d36] text-[13px] font-bold text-white"
          >
            Показать {resultCount}
          </button>
        </div>
      </div>
    </div>
  );
}
