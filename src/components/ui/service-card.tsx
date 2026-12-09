import * as React from "react";
import { ArrowUpRight, Star } from "lucide-react";

import { cn } from "@/lib/utils";

interface ServiceCardProps extends React.HTMLAttributes<HTMLDivElement> {
  imageUrl: string;
  service: string;
  person: string;
  meta: string;
  price: string;
  rating: string;
  themeColor: string;
  verified?: boolean;
  tags?: string[];
  onOpen?: () => void;
}

const DISC = 60;
const BLOCK = 74;
const FILLET = 24;
const SURFACE = "var(--background, #fff)";

const ServiceCard = React.forwardRef<HTMLDivElement, ServiceCardProps>(
  (
    {
      className,
      imageUrl,
      service,
      person,
      meta,
      price,
      rating,
      themeColor,
      verified = false,
      tags = [],
      onOpen,
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        style={{ "--theme-color": themeColor } as React.CSSProperties}
        className={cn("group w-full", className)}
        {...props}
      >
        <div className="relative">
          <button
            type="button"
            onClick={onOpen}
            aria-label={`Открыть ${service} — ${person}`}
            className="relative block aspect-[4/3] w-full overflow-hidden rounded-[22px] min-[360px]:aspect-[4/5] sm:aspect-square text-left transition-[box-shadow,transform] duration-500 ease-in-out group-hover:-translate-y-0.5"
            style={{
              boxShadow: "0 0 40px -20px hsl(var(--theme-color) / 0.55)",
            }}
          >
            <div
              className="absolute inset-0 bg-cover bg-center transition-transform duration-500 ease-in-out group-hover:scale-[1.06]"
              style={{ backgroundImage: `url(${imageUrl})` }}
            />

            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(to top, hsl(var(--theme-color) / 0.95), hsl(var(--theme-color) / 0.55) 44%, transparent 74%)",
              }}
            />

            {verified && (
              <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-1 text-[10px] font-bold text-[#1f4d36]">
                <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="m20 6-11 11-5-5" />
                </svg>
                Проверен
              </span>
            )}

            <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-black/25 px-2 py-1 text-[11px] font-medium text-white backdrop-blur-md">
              <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
              {rating}
            </div>

            <div className="absolute inset-x-0 bottom-0 flex flex-col p-3.5 pr-[66px] text-white">
              <h3 className="text-base font-bold leading-tight tracking-tight">
                {service}
              </h3>
              <p className="mt-0.5 text-xs font-medium text-white/90">
                {person}
              </p>
              <p className="text-[11px] text-white/70">{meta}</p>

              <span className="mt-2 self-start rounded-lg border border-white/25 bg-black/20 px-2 py-1 text-[11px] font-bold backdrop-blur-md">
                {price}
              </span>
            </div>
          </button>

          <div
            aria-hidden
            className="pointer-events-none absolute bottom-0 right-0"
            style={{
              width: BLOCK,
              height: BLOCK,
              borderTopLeftRadius: BLOCK - DISC / 2,
              background: SURFACE,
            }}
          />
          {[
            { bottom: BLOCK, right: 0 },
            { bottom: 0, right: BLOCK },
          ].map((pos, i) => (
            <div
              key={i}
              aria-hidden
              className="pointer-events-none absolute"
              style={{
                ...pos,
                width: FILLET,
                height: FILLET,
                background: `radial-gradient(circle at top left, transparent ${FILLET - 0.5}px, ${SURFACE} ${FILLET}px)`,
              }}
            />
          ))}
          <span
            aria-hidden
            className="absolute bottom-0 right-0 flex items-center justify-center rounded-full bg-[#1f4d36] text-white shadow-[0_8px_18px_-8px_rgba(31,77,54,0.7)] transition-[transform,background] duration-300 group-hover:scale-105 group-hover:bg-[#173a29]"
            style={{ width: DISC, height: DISC }}
          >
            <ArrowUpRight className="h-5 w-5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
        </div>

        {tags.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-[#f1efe9] px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-[#6b6861]"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }
);

ServiceCard.displayName = "ServiceCard";

export { ServiceCard };
