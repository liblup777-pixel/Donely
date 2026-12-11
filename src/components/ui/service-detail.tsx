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

import { InfoRows, PriceCompare, ReviewList } from "@/components/ui/listing-sections";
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
  onOpenChat?: (payload: {
    name: string;
    service: string;
    message?: string;
  }) => void;
}

function ServiceDetail({ provider, onClose, onOpenChat }: ServiceDetailProps) {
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
  const send = () => {
    if (!message.trim()) return;
    const text = message.trim();
    setComposerOpen(false);
    setMessage("");
    if (onOpenChat) {
      onOpenChat({
        name: provider.name,
        service: provider.service,
        message: text,
      });
    } else {
      setToast("Сообщение отправлено");
    }
  };

  const goToChat = () => {
    const text = message.trim();
    setComposerOpen(false);
    setMessage("");
    onOpenChat?.({
      name: provider.name,
      service: provider.service,
      message: text || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      <header className="border-b">
        <div className="mx-auto flex w-full max-w-xl items-center gap-2.5 px-3.5 py-2.5 md:max-w-3xl md:px-4 lg:max-w-5xl xl:max-w-6xl">
          <button
            type="button"
            onClick={onClose}
            aria-label="Назад"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-background"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0 flex-1 truncate text-sm font-semibold md:text-base">
            {provider.service}
          </div>
          <div className="h-9 w-9 shrink-0" />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-xl md:max-w-3xl md:px-4 lg:max-w-5xl xl:max-w-6xl">
          <div
            className="relative aspect-[16/10] w-full overflow-hidden text-white md:mt-4 md:aspect-[16/7] md:rounded-2xl lg:aspect-[16/6]"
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
            <div className="relative flex h-full flex-col justify-end p-4 md:p-6 lg:p-8">
              <h1 className="text-2xl font-bold leading-tight tracking-tight md:text-3xl lg:text-4xl">
                {provider.service}
              </h1>
              <div className="mt-1 text-sm font-medium text-white/95 md:text-base">
                {provider.name}
              </div>
              <div className="mt-0.5 text-xs text-white/75 md:text-sm">
                {provider.online
                  ? "онлайн"
                  : `${provider.distance.toLocaleString("ru-RU")} км`}{" "}
                · {districtLabel(provider.district)}
              </div>
            </div>
            <div className="absolute right-3.5 top-3.5 flex items-center gap-1 rounded-full bg-black/30 px-2.5 py-1 text-xs font-semibold backdrop-blur-md md:right-5 md:top-5 md:text-sm">
              <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
              {provider.rating.toFixed(1)} · {provider.reviewsCount}
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-xl px-4 pb-6 pt-5 md:max-w-3xl md:pt-6 lg:grid lg:max-w-5xl lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-start lg:gap-8 xl:max-w-6xl">
          <div className="min-w-0">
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

            <PriceCompare
              price={provider.price}
              priceLabel={`от ${formatMoney(provider.price)}`}
              unit={provider.unit}
              market={market}
              format={formatMoney}
            />

            <section className="mb-6 lg:mb-0">
              <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Район
              </h2>
              <InfoRows
                rows={[
                  ["Район", districtLabel(provider.district)],
                  ["Метро", provider.metro],
                  [
                    "Расстояние",
                    provider.online
                      ? "онлайн"
                      : `${provider.distance.toLocaleString("ru-RU")} км от вас`,
                  ],
                ]}
              />
            </section>
          </div>

          <div className="min-w-0">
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
              <ReviewList reviews={provider.reviews} />
            </section>

            <div className="mt-5 flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" />
              {provider.metro} · {districtLabel(provider.district)}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t bg-background">
        <div className="mx-auto flex w-full max-w-xl gap-2 px-3.5 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5 md:max-w-3xl md:px-4 lg:max-w-5xl xl:max-w-6xl">
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1f4d36] px-4 py-2.5 text-sm font-semibold text-white"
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
              className="mt-2.5 w-full rounded-xl bg-[#1f4d36] px-4 py-2.5 text-sm font-semibold text-white"
            >
              Отправить
            </button>
            <button
              type="button"
              onClick={goToChat}
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#cfe0d5] bg-[#e6efe9] px-4 py-2.5 text-sm font-semibold text-[#1f4d36]"
            >
              <MessageSquare className="h-4 w-4" />
              Перейти в чат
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
