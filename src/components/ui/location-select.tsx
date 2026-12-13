"use client";

import { MapPin } from "lucide-react";

import { regions } from "@/lib/locations";
import { cn } from "@/lib/utils";

interface LocationSelectProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function LocationSelect({ value, onChange, className }: LocationSelectProps) {
  return (
    <label
      className={cn(
        "city-select relative inline-flex min-w-0 h-9 items-center gap-1.5 rounded-full border border-[#e2dfd8] bg-white pl-2.5 pr-1 text-xs font-semibold text-[#4b4842]",
        className
      )}
    >
      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#1f4d36]" />
      <select
        aria-label="Локация"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-8 min-w-0 max-w-[118px] truncate cursor-pointer appearance-none rounded-full bg-transparent pr-4 text-xs font-semibold outline-none"
      >
        <option value="all">Все локации</option>
        {regions.map((region) => (
          <optgroup key={region.id} label={region.label}>
            {region.cities.map((city) => (
              <option key={city.value} value={city.value}>
                {city.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <span
        aria-hidden
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[9px] text-[#8a877f]"
      >
        ▾
      </span>
    </label>
  );
}
