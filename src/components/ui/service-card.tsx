import * as React from "react";
import { ArrowRight, Star } from "lucide-react";

import { cn } from "@/lib/utils";

interface ServiceCardProps extends React.HTMLAttributes<HTMLDivElement> {
  imageUrl: string;
  service: string;
  person: string;
  meta: string;
  price: string;
  rating: string;
  themeColor: string;
  onOpen?: () => void;
}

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
      onOpen,
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        style={{ "--theme-color": themeColor } as React.CSSProperties}
        className={cn("group aspect-square w-full", className)}
        {...props}
      >
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Открыть ${service} — ${person}`}
          className="relative block h-full w-full overflow-hidden rounded-2xl text-left shadow-lg transition-all duration-500 ease-in-out group-hover:scale-[1.03]"
          style={{
            boxShadow: "0 0 40px -18px hsl(var(--theme-color) / 0.55)",
          }}
        >
          <div
            className="absolute inset-0 bg-cover bg-center transition-transform duration-500 ease-in-out group-hover:scale-110"
            style={{ backgroundImage: `url(${imageUrl})` }}
          />

          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to top, hsl(var(--theme-color) / 0.95), hsl(var(--theme-color) / 0.55) 42%, transparent 72%)",
            }}
          />

          <div className="relative flex h-full flex-col justify-end p-3.5 text-white">
            <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-black/25 px-2 py-1 text-[11px] font-medium backdrop-blur-md">
              <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
              {rating}
            </div>

            <h3 className="text-base font-bold leading-tight tracking-tight">
              {service}
            </h3>
            <p className="mt-0.5 text-xs font-medium text-white/90">{person}</p>
            <p className="text-[11px] text-white/70">{meta}</p>

            <div className="service-card-cta mt-3 flex items-center justify-between rounded-lg border px-3 py-2 backdrop-blur-md transition-all duration-300">
              <span className="text-xs font-semibold">{price}</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </div>
          </div>
        </button>
      </div>
    );
  }
);

ServiceCard.displayName = "ServiceCard";

export { ServiceCard };
