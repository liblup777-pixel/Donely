"use client";

import { Globe } from "lucide-react";

import { useLanguage, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function LanguageSelect({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const { lang, setLang } = useLanguage();

  return (
    <label dir="ltr"
      className={cn(
        "relative inline-flex items-center gap-1 rounded-full border border-[#e6e4df] bg-white pr-1 text-[#55524c]",
        compact ? "h-8 pl-1.5" : "h-9 pl-2",
        className
      )}
    >
      <Globe className="pointer-events-none h-3.5 w-3.5 text-[#8a877f]" />
      <select
        value={lang}
        onChange={(event) => setLang(event.target.value as Lang)}
        aria-label="Language / Язык / Dil / فارسی"
        className="h-7 cursor-pointer appearance-none bg-transparent pr-3 text-[11.5px] font-bold uppercase tracking-wide outline-none"
      >
        <option value="ru">RU</option>
        <option value="en">EN</option>
        <option value="tr">TR</option>
        <option value="fa" lang="fa" title="فارسی">FA</option>
      </select>
      <span className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-[8px] text-[#a3a099]">
        ▾
      </span>
    </label>
  );
}

export { LanguageSelect };
