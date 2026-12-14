import { FavoriteButton } from "../favorite-button";
"use client";

import * as React from "react";
import { ArrowUpRight, Star } from "lucide-react";

import { thumbnail } from "@/lib/thumbnail";
import { usePhotoSwipe } from "@/components/ui/use-photo-swipe";
import { cn } from "@/lib/utils";

/**
 * NotchedProjectCard
 *
 * Cover photo with a rounded notch bitten out of the bottom-right corner.
 * The "open" arrow sits in the notch, and the title, description, price and
 * tags live below the photo, like a project card.
 */
export interface NotchedProjectCardProps {
  href?: string;
  onClick?: (photo: number) => void;
  title: string;
  description?: string;
  meta?: string;
  /** cover photograph */
  image: string;
  photos?: string[];
  imageAlt?: string;
  /** a pill at the top-left of the cover, e.g. "Аренда" */
  badge?: string;
  /** verified provider badge with a check mark */
  verifiedAuthor?: string | null;
  /** rating shown at the top-right of the cover */
  rating?: string;
  /** price shown at the bottom-left of the cover */
  price?: string;
  tags?: string[];
  /** a product screen over the photo (transparent PNG/WebP works best) */
  screen?: { src: string; alt: string; className?: string };
  /** a dark wash between the photo and the screen, 0 to 1 */
  dim?: number;
  monochrome?: boolean;
  /** the colour behind the card; the notch is painted in it */
  surface?: string;
  /** the arrow disc's fill on hover (any CSS colour) */
  accent?: string;
  /** the arrow's colour on that fill */
  accentForeground?: string;
  listingId?: string;
  ariaLabel?: string;
  className?: string;
}

export function NotchedProjectCard({
  href,
  onClick,
  title,
  description,
  meta,
  image,
  photos,
  imageAlt = "",
  badge,
  verifiedAuthor,
  rating,
  price,
  tags = [],
  screen,
  dim = screen ? 0.45 : 0,
  monochrome = false,
  surface = "hsl(var(--background))",
  accent,
  accentForeground = "#ffffff",
  listingId,
  ariaLabel,
  className,
}: NotchedProjectCardProps) {
  const [preview, setPreview] = React.useState<number | null>(null);
  const count = photos?.length ?? 0;
  const index = preview === null || preview >= count ? 0 : preview;

  function previewPhoto(event: React.PointerEvent<HTMLElement>) {
    if (event.pointerType === "touch") return;
    const { left, width } = event.currentTarget.getBoundingClientRect();
    if (!width) return;
    const position = Math.floor(((event.clientX - left) / width) * count);
    setPreview(Math.max(0, Math.min(count - 1, position)));
  }

  const swipe = usePhotoSwipe(count, step => {
    setPreview((index + step + count) % count);
  });

  const hoverProps = count > 1 ? {
    ...swipe,
    onPointerEnter: previewPhoto,
    onPointerMove: previewPhoto,
    onPointerLeave: (event: React.PointerEvent<HTMLElement>) => {
      if (event.pointerType !== "touch") setPreview(null);
    },
  } : {};

  // Warm only the neighboring images while the pointer is over this card.
  React.useEffect(() => {
    if (preview === null || !photos) return;
    for (const neighbor of [index - 1, index + 1]) {
      const url = photos[neighbor];
      if (url && !url.startsWith("data:")) new Image().src = thumbnail(url);
    }
  }, [photos, index, preview]);

  const tone = monochrome
    ? "grayscale transition-[filter,scale] duration-500 group-hover:grayscale-0 group-focus-visible:grayscale-0"
    : "transition-[scale] duration-500";

  const rootClassName = cn(
    "group notch-card flex w-full flex-col rounded-[22px] text-left outline-none focus-visible:ring-2 focus-visible:ring-[#1f4d36]/40 focus-visible:ring-offset-4 focus-visible:ring-offset-background",
    count > 1 && "[touch-action:pan-y_pinch-zoom]",
    className,
  );

  const content = (
    <>
      <div className="relative">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] bg-[#e9e8e4]">
          <img
            loading="lazy"
            decoding="async"
            src={thumbnail(photos?.[index] || image)}
            onError={event => {
              const original = photos?.[index] || image;
              if (event.currentTarget.getAttribute("src") !== original) {
                event.currentTarget.src = original;
              }
            }}
            alt={screen ? "" : imageAlt || title}
            className={cn(
              "absolute inset-0 h-full w-full object-cover",
              tone,
              !screen && "group-hover:scale-[1.04]",
            )}
          />
          {dim > 0 && (
            <div
              aria-hidden
              className="absolute inset-0"
              style={{ backgroundColor: `rgb(0 0 0 / ${dim})` }}
            />
          )}
          {screen && (
            <img
              src={screen.src}
              alt={screen.alt}
              className={cn(
                "absolute bottom-0 right-0 w-[82%] origin-bottom-right drop-shadow-[0_18px_40px_rgba(0,0,0,0.5)] group-hover:scale-[1.07]",
                tone,
                screen.className,
              )}
            />
          )}

          <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3 pr-14">
            {verifiedAuthor ? (
              <span aria-label={"Проверен · "+verifiedAuthor} className="inline-flex min-w-0 max-w-full items-center gap-1 rounded-full bg-white/95 px-2 py-1 text-[10px] font-bold text-[#1f4d36]">
                <svg
                  viewBox="0 0 24 24"
                  className="h-3 w-3 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="m20 6-11 11-5-5" />
                </svg>
                <span className="truncate">{verifiedAuthor}</span>
              </span>
            ) : badge ? (
              <span className="truncate rounded-full bg-white/90 px-2 py-1 text-[9.5px] font-bold uppercase tracking-wider text-[#1f4d36]">
                {badge}
              </span>
            ) : (
              <span />
            )}

            {rating && (
              <span className="flex items-center gap-1 rounded-full bg-black/30 px-2 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
                {rating}
              </span>
            )}
          </div>

          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/45 to-transparent"
          />

          {count > 1 && (
            <span
              aria-hidden
              className="pointer-events-none absolute bottom-1 left-3 right-[var(--notch-block)] flex gap-0.5"
            >
              {photos?.map((_, position) => (
                <span
                  key={position}
                  className={cn(
                    "h-[3px] flex-1 rounded-full shadow-sm",
                    position === index ? "bg-white" : "bg-white/40"
                  )}
                />
              ))}
            </span>
          )}

          {price && (
            <span className="absolute bottom-3 left-3 max-w-[calc(100%-var(--notch-block)-14px)] break-words rounded-lg border border-white/25 bg-white/95 px-2 py-1 text-[11px] font-bold text-[#1f4d36] shadow-sm">
              {price}
            </span>
          )}
        </div>

        <div
          aria-hidden
          className="absolute bottom-0 right-0"
          style={{
            width: "var(--notch-block)",
            height: "var(--notch-block)",
            borderTopLeftRadius:
              "calc(var(--notch-block) - var(--notch-disc) / 2)",
            background: surface,
          }}
        />
        {[
          { bottom: "var(--notch-block)", right: 0 },
          { bottom: 0, right: "var(--notch-block)" },
        ].map((pos, i) => (
          <div
            key={i}
            aria-hidden
            className="absolute"
            style={{
              ...pos,
              width: "var(--notch-fillet)",
              height: "var(--notch-fillet)",
              background: `radial-gradient(circle at top left, transparent calc(var(--notch-fillet) - 0.5px), ${surface} var(--notch-fillet))`,
            }}
          />
        ))}

        <span
          aria-hidden
          className={cn(
            "absolute bottom-0 right-0 flex items-center justify-center rounded-full bg-[#1f4d36] text-white shadow-[0_8px_18px_-8px_rgba(31,77,54,0.7)] transition-[transform,background-color,color] duration-300 group-hover:scale-105",
            accent
              ? "group-hover:bg-[var(--card-accent)] group-hover:text-[var(--card-accent-fg)]"
              : "group-hover:bg-[#173a29]",
          )}
          style={
            {
              width: "var(--notch-disc)",
              height: "var(--notch-disc)",
              "--card-accent": accent,
              "--card-accent-fg": accentForeground,
            } as React.CSSProperties
          }
        >
          <ArrowUpRight className="h-5 w-5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </div>

      <h3 className="mt-3.5 text-[17px] font-bold leading-tight tracking-tight text-[#171717] sm:text-[19px]">
        {title}
      </h3>
      {description && (
        <p className="mt-1 text-[12.5px] leading-snug text-[#55524c]">
          {description}
        </p>
      )}
      {meta && (
        <p className="mt-0.5 text-[11.5px] leading-snug text-[#8a877f]">
          {meta}
        </p>
      )}
      {tags.length > 0 && (
        <ul className="mt-2.5 flex flex-wrap gap-1.5">
          {tags.map((t, i) => (
            <li
              key={`${t}-${i}`}
              className="rounded-md bg-[#f1efe9] px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-[#6b6861]"
            >
              {t}
            </li>
          ))}
        </ul>
      )}
    </>
  );

  if (onClick) {
    return (
      <div className="relative min-w-0">
      <button
        type="button"
        {...hoverProps}
        onClick={event => {
          event.currentTarget.focus({ preventScroll: true });
          onClick(index);
        }}
        aria-label={ariaLabel || `Открыть ${title}`}
        className={rootClassName}
      >
        {content}
      </button>
      {listingId && <FavoriteButton key={listingId} id={listingId} />}
      </div>
    );
  }

  return (
    <a {...hoverProps} href={href || "#"} aria-label={ariaLabel} className={rootClassName}>
      {content}
    </a>
  );
}

export default NotchedProjectCard;
