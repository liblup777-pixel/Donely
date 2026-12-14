import { useAmount, CurrencySelect } from "@/lib/currency";
import { DraftComparison } from "./price-comparison";
import { usePlan } from "@/lib/plan";
"use client";

import { useState } from "react";
import type { ChangeEvent } from "react";
import {
  Check,
  CheckCircle2,
  Gauge,
  ImagePlus,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  Users,
  Wallet,
  X,
} from "lucide-react";

import { locationLabel, regions } from "@/lib/locations";
import { useAuth } from "@/lib/auth";
import { saveListing, contactChannelsFor } from "@/lib/save-listing";
import { supabase, type ListingRow } from "@/lib/supabase";
import { uploadPhotos } from "@/lib/photos";
import { cn } from "@/lib/utils";

const bodyTypes = [
  "Седан",
  "Хэтчбек",
  "SUV / кроссовер",
  "Купе",
  "Универсал",
  "Минивэн",
  "Пикап",
  "Кабриолет",
];

const gearboxes = ["Автомат", "Механика", "Робот", "Вариатор"];
const fuels = ["Бензин", "Дизель", "Гибрид", "Электро", "Газ"];

const contactChannels = [
  { id: "phone", label: "Телефон", icon: Phone },
  { id: "whatsapp", label: "WhatsApp", icon: MessageCircle },
  { id: "telegram", label: "Telegram", icon: Send },
  { id: "email", label: "E-mail", icon: Mail },
] as const;

type ChannelId = (typeof contactChannels)[number]["id"];

interface SellCarFormProps {
  defaultCity: string;
  onPublished?: () => void;
  listing?: ListingRow;
  onCancel?: () => void;
}

const inputClass =
  "h-10 w-full rounded-xl border border-[#dcd9d3] bg-white px-3 text-[13px] outline-none transition focus:border-[#1f4d36] focus:ring-1 focus:ring-[#1f4d36]/15";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11.5px] font-semibold text-[#55524c]">
        {label}
      </span>
      {children}
      {hint && (
        <span className="mt-1 block text-[10.5px] text-[#8a877f]">{hint}</span>
      )}
    </label>
  );
}

export function SellCarForm({
  defaultCity,
  onPublished,
  listing,
  onCancel,
}: SellCarFormProps) {
  const { user } = useAuth();
  const photoLimit = usePlan().plan === "premium" ? Infinity : 30;
  const details = listing?.details;
  const [make, setMake] = useState(String(details?.make ?? ""));
  const [model, setModel] = useState(String(details?.model ?? ""));
  const [year, setYear] = useState(String(details?.year ?? ""));
  const [bodyType, setBodyType] = useState(String(details?.bodyType ?? bodyTypes[0]));
  const [gearbox, setGearbox] = useState(String(details?.gearbox ?? gearboxes[0]));
  const [fuel, setFuel] = useState(String(details?.fuel ?? fuels[0]));
  const [mileage, setMileage] = useState(String(details?.mileage ?? ""));
  const {value:price, change:setPrice, eur, fx} = useAmount(listing?.price);
  const [city, setCity] = useState(defaultCity);
  const [address, setAddress] = useState(String(listing?.address ?? ""));
  const [owners, setOwners] = useState(String(details?.owners ?? "1"));
  const [description, setDescription] = useState(String(listing?.description ?? ""));
  const [photos, setPhotos] = useState<string[]>(listing?.photos ?? []);
  const [channels, setChannels] = useState<Record<ChannelId, boolean>>(
    () => contactChannelsFor(listing)
  );
  const [phone, setPhone] = useState(String(listing?.contacts?.phone ?? "+357 "));
  const [email, setEmail] = useState(String(listing?.contacts?.email ?? ""));
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const [uploading, setUploading] = useState(false);

  const addPhotos = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []).slice(
      0,
      Math.max(0, photoLimit - photos.length)
    );
    event.target.value = "";
    if (files.length === 0) return;
    setUploading(true);
    const urls = await uploadPhotos(files, user?.id ?? null);
    setUploading(false);
    if (urls.length > 0) {
      setPhotos((prev) => [...prev, ...urls].slice(0, photoLimit));
    }
    if (urls.length !== files.length) setErrors(["Не все фотографии загрузились. Проверьте соединение и добавьте недостающие фото ещё раз."]);
  };

  const toggleChannel = (id: ChannelId) =>
    setChannels((prev) => ({ ...prev, [id]: !prev[id] }));

  const validate = () => {
    const next: string[] = [];
    if (!make.trim()) next.push("Укажите марку автомобиля");
    if (!model.trim()) next.push("Укажите модель");
    if (!year.trim()) next.push("Укажите год выпуска");
    if (!mileage.trim()) next.push("Укажите пробег");
    if (!(Number(price.replace(/\s/g, "")) > 0)) next.push("Укажите цену");
    if (!address.trim()) next.push("Укажите район или адрес осмотра");
    if (!description.trim()) next.push("Добавьте описание автомобиля");
    if (photos.length === 0) next.push("Добавьте хотя бы одно фото");
    if (channels.phone && phone.replace(/\D/g, "").length < 6)
      next.push("Укажите корректный телефон");
    if (channels.email && !email.includes("@"))
      next.push("Укажите корректный e-mail");
    return next;
  };

  const submit = async () => {
    const next = validate();
    setErrors(next);
    if (next.length > 0) return;
    if (uploading) return;

    if (supabase || listing) {
      setSaving(true);
      const { error } = await saveListing({
        owner_id: user?.id ?? null,
        kind: "auto",
        deal: "sell",
        title: `${make.trim()} ${model.trim()}`.trim(),
        city: listing && city === defaultCity ? listing.city : locationLabel(city),
        address: address.trim(),
        price: eur,
        description: description.trim(),
        photos,
        details: {
          make,
          model,
          year,
          bodyType,
          gearbox,
          fuel,
          mileage,
          owners,
        },
        contacts: {
          channels: Object.entries(channels)
            .filter(([, enabled]) => enabled)
            .map(([id]) => id),
          phone,
          email,
        },
      }, listing);
      setSaving(false);
      if (error) {
        const friendly = error.message.includes("photo_limit") ? "Можно добавить до 30 фото. Проверьте текущий тариф." : error.message.includes("listing_limit")
          ? "Достигнут лимит — 20 объявлений. Удалите лишние, чтобы добавить новое."
          : error.message.includes("listing_rate_limit")
            ? "Слишком много новых объявлений за час. Попробуйте позже."
            : `Не удалось сохранить: ${error.message}`;
        setErrors([friendly]);
        return;
      }
    }
    onPublished?.();
    if (listing) return;
    setSubmitted(true);
  };

  const reset = () => {
    setSubmitted(false);
    setMake("");
    setModel("");
    setYear("");
    setBodyType(bodyTypes[0]);
    setGearbox(gearboxes[0]);
    setFuel(fuels[0]);
    setMileage("");
    setPrice("");
    setCity(defaultCity);
    setAddress("");
    setOwners("1");
    setDescription("");
    setPhotos([]);
    setChannels({ phone: true, whatsapp: true, telegram: false, email: false });
    setPhone("+357 ");
    setEmail("");
    setErrors([]);
  };

  if (submitted) {
    return (
      <div className="mt-4 rounded-2xl border border-[#eae8e3] bg-white p-6 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#e6efe9] text-[#1f4d36]">
          <CheckCircle2 className="h-7 w-7" />
        </span>
        <h3 className="mt-3 text-lg font-bold tracking-tight">
          Объявление отправлено на проверку
        </h3>
        <p className="mx-auto mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-[#77746d]">
          Проверим данные и опубликуем автомобиль в течение дня. Уведомление
          придёт в личный кабинет.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-4 h-10 rounded-xl bg-[#1f4d36] px-5 text-[13px] font-semibold text-white"
        >
          Разместить ещё автомобиль
        </button>
      </div>
    );
  }

  return (
    <div className="mt-4 max-w-2xl rounded-2xl border border-[#eae8e3] bg-white p-4">
      {onCancel && (
        <button type="button" disabled={saving} onClick={onCancel} className="float-right rounded-lg px-3 py-1 text-sm font-semibold text-[#1f4d36]">
          Отмена
        </button>
      )}
      <h3 className="text-base font-bold tracking-tight">
        {listing ? "Редактировать автомобиль" : "Продать автомобиль"}
      </h3>
      <p className="mt-1 text-[12.5px] leading-relaxed text-[#77746d]">
        Подробное объявление повышает доверие покупателей и ускоряет продажу.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Марка">
          <input
            value={make}
            onChange={(event) => setMake(event.target.value)}
            placeholder="Например, Toyota"
            className={inputClass}
          />
        </Field>
        <Field label="Модель">
          <input
            value={model}
            onChange={(event) => setModel(event.target.value)}
            placeholder="Например, Corolla"
            className={inputClass}
          />
        </Field>

        <Field label="Год выпуска">
          <input
            inputMode="numeric"
            value={year}
            onChange={(event) =>
              setYear(event.target.value.replace(/\D/g, "").slice(0, 4))
            }
            placeholder="Например, 2021"
            className={inputClass}
          />
        </Field>
        <Field label="Пробег, км">
          <div className="relative">
            <Gauge className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a877f]" />
            <input
              inputMode="numeric"
              value={mileage}
              onChange={(event) =>
                setMileage(event.target.value.replace(/[^\d\s]/g, ""))
              }
              placeholder="Например, 68000"
              className={cn(inputClass, "pl-8")}
            />
          </div>
        </Field>

        <Field label="Тип кузова">
          <select
            value={bodyType}
            onChange={(event) => setBodyType(event.target.value)}
            className={inputClass}
          >
            {bodyTypes.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
        <Field label="Коробка передач">
          <select
            value={gearbox}
            onChange={(event) => setGearbox(event.target.value)}
            className={inputClass}
          >
            {gearboxes.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>

        <Field label="Топливо">
          <select
            value={fuel}
            onChange={(event) => setFuel(event.target.value)}
            className={inputClass}
          >
            {fuels.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
        <div className="sm:col-span-2"><CurrencySelect details /></div>
        <Field label={"Цена, " + fx.sign}>
          <div className="relative">
            <Wallet className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a877f]" />
            <input
              inputMode="decimal"
              value={price}
              onChange={(event) =>
                setPrice(event.target.value)
              }
              placeholder="Например, 18500"
              className={cn(inputClass, "pl-8")}
            />
          </div>
        </Field>

        <Field label="Локация: страна и город">
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a877f]" />
            <select
              value={city}
              onChange={(event) => setCity(event.target.value)}
              className={cn(inputClass, "pl-8")}
            >
              {listing && !regions.some(region => region.cities.some(item => item.value === defaultCity)) && (
                <option value={defaultCity}>{listing.city}</option>
              )}
              {regions.map((region) => (
                <optgroup key={region.id} label={region.label}>
                  {region.cities.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
        </Field>
        <div className="sm:col-span-2">
          <DraftComparison price={String(eur ?? "")} city={listing && city === defaultCity ? listing.city : locationLabel(city)}
            draft={{ id: listing?.id, rent: listing?.deal === "rent", kind: "auto", make, model, year }} />
        </div>
        <Field label="Район или адрес осмотра">
          <input
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            placeholder="Например, Лимассол, район Гермасойя"
            className={inputClass}
          />
        </Field>

        <Field
          label="Количество владельцев по документам"
          hint="Сколько собственников указано в техпаспорте"
        >
          <div className="relative">
            <Users className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8a877f]" />
            <select
              value={owners}
              onChange={(event) => setOwners(event.target.value)}
              className={cn(inputClass, "pl-8")}
            >
              <option value="1">1 владелец</option>
              <option value="2">2 владельца</option>
              <option value="3">3 владельца</option>
              <option value="4+">4 и больше</option>
            </select>
          </div>
        </Field>
      </div>

      <div className="mt-3">
        <Field
          label="Описание автомобиля"
          hint={`${description.length}/600 символов`}
        >
          <textarea
            value={description}
            onChange={(event) =>
              setDescription(event.target.value.slice(0, 600))
            }
            rows={4}
            placeholder="Расскажите о состоянии, комплектации, истории обслуживания, ДТП и причине продажи."
            className="w-full resize-y rounded-xl border border-[#dcd9d3] bg-white px-3 py-2.5 text-[13px] leading-relaxed outline-none transition focus:border-[#1f4d36] focus:ring-1 focus:ring-[#1f4d36]/15"
          />
        </Field>
      </div>

      <div className="mt-3">
        <div className="mb-1.5 flex items-center justify-between text-[11.5px] font-semibold text-[#55524c]">
          <span>Фотографии</span>
          <span className="font-normal text-[#8a877f]">{photos.length}/{photoLimit === Infinity ? "∞" : photoLimit}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {photos.map((src, index) => (
            <div
              key={`${index}-${src.slice(0, 20)}`}
              className="relative h-[74px] w-[74px] overflow-hidden rounded-xl border border-[#e6e4df]"
            >
              <img
                src={src}
                alt={`Фото ${index + 1}`}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() =>
                  setPhotos((prev) => prev.filter((_, i) => i !== index))
                }
                aria-label="Удалить фото"
                className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-black/55 text-white"
              >
                <X className="h-3 w-3" />
              </button>
              {index === 0 && (
                <span className="absolute bottom-1 left-1 rounded bg-black/55 px-1 text-[8.5px] font-semibold text-white">
                  Главное
                </span>
              )}
            </div>
          ))}
          {photos.length < photoLimit && (
            <label className="flex h-[74px] w-[74px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border border-dashed border-[#c9c6bf] bg-[#f7f6f2] text-[#77746d] hover:border-[#1f4d36]/40">
              <ImagePlus className="h-5 w-5" />
              <span className="text-[9.5px] font-semibold">Добавить</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(event) => void addPhotos(event)}
                className="hidden"
              />
            </label>
          )}
        </div>
      </div>

      <div className="mt-4">
        <span className="mb-1.5 block text-[11.5px] font-semibold text-[#55524c]">
          Способы связи
        </span>
        <div className="flex flex-wrap gap-1.5">
          {contactChannels.map((channel) => {
            const Icon = channel.icon;
            const active = channels[channel.id];
            return (
              <button
                key={channel.id}
                type="button"
                onClick={() => toggleChannel(channel.id)}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold transition",
                  active
                    ? "border-[#1f4d36] bg-[#e6efe9] text-[#1f4d36]"
                    : "border-[#dcd9d3] bg-white text-[#77746d]"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {channel.label}
                {active && <Check className="h-3 w-3" />}
              </button>
            );
          })}
        </div>

        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {channels.phone && (
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-[#8a877f]">
                Телефон
              </span>
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+357 99 123 456"
                className={inputClass}
              />
            </label>
          )}
          {channels.email && (
            <label className="block">
              <span className="mb-1 block text-[10.5px] font-semibold text-[#8a877f]">
                E-mail
              </span>
              <input
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="mail@example.com"
                className={inputClass}
              />
            </label>
          )}
        </div>
      </div>

      {errors.length > 0 && (
        <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11.5px] text-rose-700">
          <p className="font-semibold">Проверьте форму:</p>
          <ul className="mt-1 list-inside list-disc space-y-0.5">
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      <button
        type="button"
        onClick={submit}
        disabled={saving || uploading}
        className="mt-4 h-11 w-full rounded-xl bg-[#1f4d36] text-[13.5px] font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
      >
        {saving ? "Сохраняем…" : listing ? "Сохранить изменения" : "Разместить автомобиль"}
      </button>
      <p className="mt-2 text-center text-[10.5px] leading-relaxed text-[#8a877f]">
        Размещая объявление, вы подтверждаете, что автомобиль принадлежит вам
        или вы действуете по доверенности.
      </p>
    </div>
  );
}
