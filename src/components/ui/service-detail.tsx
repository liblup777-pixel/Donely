"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  Star,
} from "lucide-react";

import { ServiceMap } from "@/components/ui/service-map";
import type { Provider } from "@/lib/providers";
import {
  customerCoords,
  districtLabel,
  formatMoney,
  providerCoords,
} from "@/lib/providers";

interface ServiceDetailProps {
  provider: Provider;
  onClose: () => void;
}

function stars(rating: number) {
  const full = Math.round(rating);
  return "★★★★★".slice(0, full) + "☆☆☆☆☆".slice(0, 5 - full);
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function ServiceDetail({ provider, onClose }: ServiceDetailProps) {
  const [composerOpen, setComposerOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.body.classList.add("overflow-hidden");
    return () => document.body.classList.remove("overflow-hidden");
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (composerOpen) {
        setComposerOpen(false);
        return;
      }
      onClose();
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [composerOpen, onClose]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(timer);
  }, [toast]);

  const { market } = provider;
  const coords = providerCoords[provider.id] ?? customerCoords;
  const routeUrl = `https://yandex.ru/maps/?rtext=${customerCoords[0]},${customerCoords[1]}~${coords[0]},${coords[1]}&rtt=pd`;
  const diff = Math.round(((provider.price - market.avg) / market.avg) * 100);
  const marketKind = diff <= -5 ? "below" : diff >= 5 ? "above" : "mid";

  const markerPos = Math.min(
    100,
    Math.max(0, ((provider.price - market.min) / (market.max - market.min)) * 100)
  );
  const avgPos = Math.min(
    100,
    Math.max(0, ((market.avg - market.min) / (market.max - market.min)) * 100)
  );

  const marketBadge =
    marketKind === "below"
      ? `ниже рынка на ${Math.abs(diff)}%`
      : marketKind === "above"
        ? `выше рынка на ${diff}%`
        : "в рынке";

  const marketText =
    marketKind === "below"
      ? `На ${Math.abs(diff)}% дешевле среднего по району — хорошая цена за такой объём работы.`
      : marketKind === "above"
        ? `На ${diff}% дороже среднего по району. Обычно это оправдано опытом, гарантией или срочностью.`
        : "Цена близка к средней по району.";

  const send = () => {
    if (!message.trim()) return;
    setComposerOpen(false);
    setMessage("");
    setToast("Сообщение отправлено");
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      <header className="flex items-center gap-2.5 border-b px-3.5 py-2.5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Назад"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-background"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="min-w-0 flex-1 truncate text-sm font-semibold">
          {provider.service}
        </div>
        <div className="h-9 w-9 shrink-0" />
      </header>

      <div className="flex-1 overflow-y-auto">
        <div
          className="relative mx-auto aspect-[16/10] w-full max-w-xl overflow-hidden text-white"
          style={{ "--theme-color": provider.themeColor } as React.CSSProperties}
        >
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${provider.imageUrl})` }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to top, hsl(var(--theme-color) / 0.95), hsl(var(--theme-color) / 0.45) 48%, transparent 80%)",
            }}
          />
          <div className="relative flex h-full flex-col justify-end p-4">
            <h1 className="text-2xl font-bold leading-tight tracking-tight">
              {provider.service}
            </h1>
            <div className="mt-1 text-sm font-medium text-white/95">
              {provider.name}
            </div>
            <div className="mt-0.5 text-xs text-white/75">
              {provider.online
                ? "онлайн"
                : `${provider.distance.toLocaleString("ru-RU")} км`}{" "}
              · {districtLabel(provider.district)}
            </div>
          </div>
          <div className="absolute right-3.5 top-3.5 flex items-center gap-1 rounded-full bg-black/30 px-2.5 py-1 text-xs font-semibold backdrop-blur-md">
            <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
            {provider.rating.toFixed(1)} · {provider.reviewsCount}
          </div>
        </div>

        <div className="mx-auto max-w-xl px-4 pb-6 pt-5">
          <section className="mb-6">
            <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              О услуге
            </h2>
            <p className="text-sm text-foreground/80">{provider.description}</p>
          </section>

          <section className="mb-6">
            <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Виды услуг
            </h2>
            <ul className="overflow-hidden rounded-xl border">
              {provider.includes.map((item) => (
                <li
                  key={item.name}
                  className="flex items-center justify-between gap-3 border-b px-3.5 py-2.5 text-sm last:border-b-0"
                >
                  <span>{item.name}</span>
                  <span className="whitespace-nowrap text-xs text-muted-foreground">
                    {item.price ? `от ${formatMoney(item.price)}` : "бесплатно"}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="mb-6 rounded-xl border p-4">
            <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Стоимость
            </h2>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-2xl font-bold tracking-tight">
                  от {formatMoney(provider.price)}
                </div>
                <div className="text-xs text-muted-foreground">
                  {provider.unit}
                </div>
              </div>
              <span
                className={
                  marketKind === "below"
                    ? "whitespace-nowrap rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800"
                    : marketKind === "above"
                      ? "whitespace-nowrap rounded-full bg-orange-100 px-2.5 py-1 text-xs font-semibold text-orange-900"
                      : "whitespace-nowrap rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-foreground"
                }
              >
                {marketBadge}
              </span>
            </div>

            <div className="mt-4">
              <div className="relative h-2 rounded-full bg-gradient-to-r from-emerald-200 via-amber-200 to-orange-200">
                <div
                  className="absolute -top-1 h-4 w-0.5 -translate-x-px rounded bg-black/35"
                  style={{ left: `${avgPos}%` }}
                />
                <div
                  className="absolute -top-1.5 h-5 w-5 -translate-x-1/2 rounded-full border-[3px] border-foreground bg-background shadow"
                  style={{ left: `${markerPos}%` }}
                />
              </div>
              <div className="mt-2.5 flex justify-between gap-2 text-[11px] text-muted-foreground">
                <span>{formatMoney(market.min)}</span>
                <span>
                  средняя <b className="font-semibold text-foreground">{formatMoney(market.avg)}</b>
                </span>
                <span>{formatMoney(market.max)}</span>
              </div>
            </div>

            <p className="mt-3 text-xs text-muted-foreground">{marketText}</p>
          </section>

          <section className="mb-6">
            <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Район
            </h2>
            <div className="flex flex-col gap-2 rounded-xl border p-3.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Район</span>
                <b className="font-semibold">{districtLabel(provider.district)}</b>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Метро</span>
                <b className="font-semibold">{provider.metro}</b>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Расстояние</span>
                <b className="font-semibold">
                  {provider.online
                    ? "онлайн"
                    : `${provider.distance.toLocaleString("ru-RU")} км от вас`}
                </b>
              </div>
            </div>
          </section>

          <section className="mb-6">
            <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              На карте
            </h2>
            <ServiceMap
              coords={coords}
              themeColor={provider.themeColor}
              distance={provider.distance}
              online={provider.online}
            />
            <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>
                Вы здесь · {districtLabel(provider.district)} · {provider.metro}
              </span>
              {!provider.online && (
                <a
                  href={routeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border bg-background px-2.5 py-1.5 font-semibold text-foreground"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Маршрут
                </a>
              )}
            </div>
          </section>

          <section>
            <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Отзывы заказчиков
            </h2>
            <div className="flex flex-col gap-2.5">
              {provider.reviews.map((review) => (
                <article
                  key={`${review.name}-${review.date}`}
                  className="rounded-xl border p-3.5"
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-[11px] text-muted-foreground">
                        {initials(review.name)}
                      </span>
                      {review.name}
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                      {review.date}
                    </span>
                  </div>
                  <div className="mt-1.5 text-[11px] tracking-wider text-amber-500">
                    {stars(review.rating)}
                  </div>
                  <p className="mt-1.5 text-sm text-foreground/80">
                    {review.text}
                  </p>
                </article>
              ))}
            </div>
          </section>

          <div className="mt-5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5" />
            {provider.metro} · {districtLabel(provider.district)}
          </div>
        </div>
      </div>

      <div className="flex gap-2 border-t bg-background px-3.5 py-2.5">
        <button
          type="button"
          onClick={() => setComposerOpen(true)}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          <MessageSquare className="h-4 w-4" />
          Написать
        </button>
        <a
          href={`tel:${provider.phone.replace(/[^+\d]/g, "")}`}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border bg-background px-4 py-2.5 text-sm font-semibold"
        >
          <Phone className="h-4 w-4" />
          Позвонить
        </a>
      </div>

      {composerOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/35"
          onClick={() => setComposerOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-t-2xl bg-background p-4"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <b className="text-sm">Сообщение</b>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Закрыть"
                className="text-xl leading-none text-muted-foreground"
              >
                ×
              </button>
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              Исполнитель: {provider.name} · {provider.service}
            </div>
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={4}
              placeholder="Опишите задачу: что нужно сделать, когда удобно…"
              className="mt-3 w-full resize-none rounded-xl border bg-background px-3 py-2.5 text-sm outline-none focus:border-foreground"
            />
            <button
              type="button"
              onClick={send}
              className="mt-2.5 w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Отправить
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-20 left-1/2 z-[70] -translate-x-1/2 rounded-full bg-foreground px-3.5 py-2 text-xs text-background">
          {toast}
        </div>
      )}
    </div>
  );
}

export { ServiceDetail };
