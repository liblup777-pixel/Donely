import { useAmount, CurrencySelect } from "@/lib/currency";
import { DraftComparison } from "./price-comparison";
import { usePlan } from "@/lib/plan";
"use client";

import { useRef, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ImagePlus,
  MapPin,
  Phone,
  Plus,
  Tag,
  X,
} from "lucide-react";

import { locationLabel, regions } from "@/lib/locations";
import { useAuth } from "@/lib/auth";
import { saveListing } from "@/lib/save-listing";
import { supabase, type ListingRow } from "@/lib/supabase";
import { uploadPhotos } from "@/lib/photos";
import { cn } from "@/lib/utils";

const serviceCategories = [
  "Ремонт и быт",
  "Красота и здоровье",
  "Обучение",
  "Клининг",
  "IT и дизайн",
  "Транспорт",
  "Фото и видео",
  "Другое",
];

const productCategories = [
  "Электроника",
  "Мебель и интерьер",
  "Одежда и аксессуары",
  "Дом и сад",
  "Детские товары",
  "Спорт и отдых",
  "Автотовары",
  "Другое",
];

const serviceUnits = [
  "за услугу",
  "за час",
  "за выезд",
  "за день",
  "за м²",
  "за месяц",
];

const productUnits = ["за штуку", "за комплект", "за набор", "за кг", "за пару"];

const features = [
  "Выезд к клиенту",
  "Онлайн",
  "Доставка",
  "Гарантия",
  "Свои материалы",
  "Срочно",
  "Лицензия",
  "Торг",
];

const inputClass =
  "h-11 w-full rounded-xl border border-[#dcd9d3] bg-white px-3 text-[14px] text-[#171717] outline-none transition placeholder:text-[#a3a099] focus:border-[#9fbfae] focus:ring-2 focus:ring-[#1f4d36]/10";

function Field({
  label,
  hint,
  error,
  required,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 flex items-baseline justify-between gap-2 text-[12.5px] font-semibold text-[#38352f]">
        <span>
          {label}
          {required && <span className="ml-0.5 text-[#b42318]">*</span>}
        </span>
        {hint && (
          <span className="text-[10.5px] font-normal text-[#8a877f]">{hint}</span>
        )}
      </span>
      {children}
      {error && <span className="mt-1 block text-[11px] text-[#b42318]">{error}</span>}
    </label>
  );
}

function Section({
  step,
  title,
  hint,
  children,
}: {
  step: number;
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[#eae8e3] bg-white p-4">
      <div className="mb-3 flex items-start gap-2.5">
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#e6efe9] text-[11px] font-bold text-[#1f4d36]">
          {step}
        </span>
        <div>
          <h2 className="text-[14px] font-bold tracking-tight">{title}</h2>
          {hint && <p className="mt-0.5 text-[11.5px] text-[#8a877f]">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex items-center gap-2.5 text-left"
    >
      <span
        className={cn(
          "relative h-[22px] w-[38px] shrink-0 rounded-full transition",
          checked ? "bg-[#1f4d36]" : "bg-[#dcd9d3]",
        )}
      >
        <span
          className={cn(
            "absolute top-[3px] h-4 w-4 rounded-full bg-white shadow transition",
            checked ? "left-[19px]" : "left-[3px]",
          )}
        />
      </span>
      <span className="text-[12.5px] text-[#55524c]">{label}</span>
    </button>
  );
}

export function ListingForm({
  onClose,
  initialKind = "service",
  onPublished,
  listing,
}: {
  onClose: () => void;
  initialKind?: "service" | "product";
  onPublished?: () => void;
  listing?: ListingRow;
}) {
  const { user } = useAuth();
  const photoLimit = usePlan().plan === "premium" ? Infinity : 30;
  const details = listing?.details;
  const photoInput = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<"service" | "product">(initialKind);
  const [saving, setSaving] = useState(false);
  const [photos, setPhotos] = useState<string[]>(listing?.photos ?? []);
  const [category, setCategory] = useState(String(details?.category ?? ""));
  const [title, setTitle] = useState(String(listing?.title ?? ""));
  const [description, setDescription] = useState(String(listing?.description ?? ""));
  const {value:price, change:setPrice, eur, fx} = useAmount(listing?.price);
  const [unit, setUnit] = useState(String(details?.unit ?? (kind === "service" ? serviceUnits[0] : productUnits[0])));
  const [negotiable, setNegotiable] = useState(details?.negotiable === true);
  const [city, setCity] = useState(locationLabel(listing?.city ?? ""));
  const [district, setDistrict] = useState(String(listing?.address ?? ""));
  const [phone, setPhone] = useState(String(listing?.contacts?.phone ?? ""));
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>(
    Array.isArray(details?.features) ? details.features : listing ? [] : ["Выезд к клиенту"]
  );

  const units = kind === "service" ? serviceUnits : productUnits;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [published, setPublished] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);
  const [uploading, setUploading] = useState(false);

  const readPhotos = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []).slice(0, Math.max(0, photoLimit - photos.length));
    event.target.value = "";
    if (files.length === 0) return;

    setUploading(true);
    const urls = await uploadPhotos(files, user?.id ?? null);
    setUploading(false);
    if (urls.length > 0) {
      setPhotos((prev) => [...prev, ...urls].slice(0, photoLimit));
      setErrors((prev) => ({ ...prev, photos: "" }));
    }
    if (urls.length !== files.length) setErrors(prev => ({ ...prev, photos: "Не все фотографии загрузились. Проверьте соединение и добавьте недостающие фото ещё раз." }));
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const toggleFeature = (feature: string) => {
    setSelectedFeatures((prev) =>
      prev.includes(feature)
        ? prev.filter((item) => item !== feature)
        : [...prev, feature],
    );
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (photos.length === 0) next.photos = "Добавьте хотя бы одно фото";
    if (!category) next.category = "Выберите категорию";
    if (title.trim().length < 5) next.title = "Название — минимум 5 символов";
    if (description.trim().length < 20)
      next.description = "Описание — минимум 20 символов";
    if (!Number.isFinite(Number(price)) || Number(price) <= 0) next.price = "Укажите цену больше нуля";
    if (!city) next.city = "Выберите город";
    if (phone.replace(/\D/g, "").length < 8)
      next.phone = "Укажите телефон для связи";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const publish = async () => {
    if (uploading) return;
    if (!validate()) return;
    if (!user || !supabase) {
      setErrors((prev) => ({
        ...prev,
        form: "Войдите в аккаунт, чтобы опубликовать объявление.",
      }));
      return;
    }
    setErrors((prev) => ({ ...prev, form: "" }));

    setSaving(true);
    const { error } = await saveListing({
      owner_id: user.id,
      kind: kind === "service" ? "service" : "goods",
      deal: "sell",
      title: title.trim(),
      city: city,
      address: district.trim() || null,
      price: eur,
      description: description.trim(),
      photos,
      details: {
        category,
        unit,
        features: selectedFeatures,
        negotiable,
      },
      contacts: { phone },
    }, listing);
    setSaving(false);
    if (error) {
      const friendly = error.message.includes("photo_limit") ? "Можно добавить до 30 фото. Проверьте текущий тариф." : error.message.includes("listing_limit")
        ? "Достигнут лимит — 20 объявлений. Удалите лишние, чтобы добавить новое."
        : error.message.includes("listing_rate_limit")
          ? "Слишком много новых объявлений за час. Попробуйте позже."
          : `Не удалось сохранить: ${error.message}`;
      setErrors((prev) => ({ ...prev, form: friendly }));
      return;
    }
    onPublished?.();
    if (listing) return;
    setPublished(true);
  };

  const saveDraft = () => {
    setDraftSaved(true);
    window.setTimeout(() => setDraftSaved(false), 2400);
  };

  const formatPreviewPrice = () => {
    const formatted = fx.money(eur ?? 0);
    return negotiable ? `${formatted} · торг` : formatted;
  };

  if (published) {
    return (
      <div className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-[#f2f2ef] px-5 py-10">
        <div className="w-full max-w-md rounded-[28px] border border-[#eae8e3] bg-white p-6 text-center shadow-[0_24px_60px_-30px_rgba(31,77,54,0.45)]">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#e6efe9] text-[#1f4d36]">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-[24px] font-bold leading-tight tracking-tight">
            Объявление опубликовано
          </h2>
          <p className="mt-2 text-[13px] leading-relaxed text-[#77746d]">
            Оно уже доступно всем на вкладке «Товары и услуги».
          </p>
          <div className="mt-5 rounded-2xl bg-[#f7f6f2] p-3.5 text-left">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] text-[#8a877f]">
                {kind === "service" ? "Услуга" : "Товар"} · {category || "Категория"}
              </span>
              <span className="text-[13px] font-bold text-[#1f4d36]">
                {formatPreviewPrice()}
              </span>
            </div>
            <div className="mt-1 text-[14px] font-bold">{title}</div>
            <div className="mt-0.5 text-[11.5px] text-[#8a877f]">
              {[city, district].filter(Boolean).join(" · ") || "Локация не указана"}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="mt-5 h-11 w-full rounded-xl bg-[#1f4d36] text-[14px] font-semibold text-white"
          >
            Вернуться в кабинет
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[80] flex flex-col bg-[#f2f2ef]">
      <header className="flex flex-none items-center gap-2.5 border-b border-[#e4e2dc] bg-[#f2f2ef] px-4 py-2.5 md:px-6">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          aria-label="Назад"
          className="flex h-9 w-9 flex-none items-center justify-center rounded-[10px] border border-[#e0ded8] bg-white"
        >
          <ArrowLeft className="h-[18px] w-[18px]" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-bold">{listing ? "Редактирование объявления" : "Новое объявление"}</div>
          <div className="truncate text-[11px] text-[#8a877f]">
            {kind === "service" ? "Услуга" : "Товар"}{!listing && " · публикация за пару минут"}
          </div>
        </div>
        {!listing && <span className="hidden rounded-full bg-[#e6efe9] px-2.5 py-1 text-[11px] font-bold text-[#1f4d36] sm:inline">
          Черновик
        </span>}
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl px-4 pb-28 pt-4 md:px-6">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h1 className="text-[28px] font-bold leading-none tracking-[-0.04em] sm:text-[32px]">
                {listing ? "Редактировать" : "Разместите объявление"}
              </h1>
              <p className="mt-2 text-[13px] text-[#77746d]">
                Чем подробнее описание, тем больше откликов.
              </p>
            </div>
            {!listing && <div className="flex rounded-xl bg-[#e9e8e4] p-1">
              {(
                [
                  ["service", "Услуга"],
                  ["product", "Товар"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setKind(value);
                    setUnit(
                      value === "service" ? serviceUnits[0] : productUnits[0]
                    );
                  }}
                  className={cn(
                    "h-8 rounded-[9px] px-3.5 text-xs font-semibold transition",
                    kind === value
                      ? "bg-white text-[#171717] shadow-sm"
                      : "text-[#77746d]",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>}
          </div>

          {Object.values(errors).some(Boolean) && (
            <div className="mb-4 rounded-xl border border-[#f3c7c0] bg-[#fff4f1] px-3.5 py-2.5 text-[12px] font-medium text-[#9f2d20]">
              Заполните обязательные поля — они отмечены ниже.
            </div>
          )}

          <div className="space-y-3">
            <Section
              step={1}
              title="Фотографии"
              hint={photoLimit === Infinity ? "Первое фото станет обложкой." : "До 30 фото. Первое станет обложкой."}
            >
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {photos.map((src, index) => (
                  <div
                    key={src.slice(0, 40) + index}
                    className="group relative aspect-square overflow-hidden rounded-xl border border-[#e6e4df] bg-[#f5f5f4]"
                  >
                    <img
                      src={src}
                      alt={`Фото ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoto(index)}
                      aria-label="Удалить фото"
                      className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-black/55 text-white backdrop-blur-sm"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                    {index === 0 && (
                      <span className="absolute bottom-1.5 left-1.5 rounded-full bg-white/95 px-1.5 py-0.5 text-[8.5px] font-bold text-[#1f4d36]">
                        Обложка
                      </span>
                    )}
                  </div>
                ))}

                {photos.length < photoLimit && (
                  <button
                    type="button"
                    onClick={() => photoInput.current?.click()}
                    className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#c9c6bf] bg-[#f7f6f2] text-[#77746d] transition hover:border-[#1f4d36]/40 hover:bg-[#eef3ef]"
                  >
                    <ImagePlus className="h-5 w-5" />
                    <span className="text-[10.5px] font-semibold">
                      {uploading ? "Загрузка…" : "Добавить"}
                    </span>
                    <span className="text-[9.5px] text-[#a3a099]">
                      {photos.length}/{photoLimit === Infinity ? "∞" : photoLimit}
                    </span>
                  </button>
                )}
              </div>
              <input
                ref={photoInput}
                type="file"
                accept="image/*"
                multiple
                onChange={(event) => void readPhotos(event)}
                className="hidden"
              />
              {errors.photos && (
                <p className="mt-1.5 text-[11px] text-[#b42318]">{errors.photos}</p>
              )}
            </Section>

            <Section
              step={2}
              title="Что вы предлагаете"
              hint="Название и категория помогают найти объявление."
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Категория" required error={errors.category}>
                  <div className="relative">
                    <select
                      value={category}
                      onChange={(event) => {
                        setCategory(event.target.value);
                        setErrors((prev) => ({ ...prev, category: "" }));
                      }}
                      className={cn(
                        inputClass,
                        "appearance-none pr-9",
                        !category && "text-[#a3a099]",
                      )}
                    >
                      <option value="">Выберите категорию</option>
                      {(kind === "service"
                        ? serviceCategories
                        : productCategories
                      ).map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a877f]" />
                  </div>
                </Field>

                <Field label="Название" required error={errors.title}>
                  <input
                    value={title}
                    onChange={(event) => {
                      setTitle(event.target.value);
                      setErrors((prev) => ({ ...prev, title: "" }));
                    }}
                    placeholder={
                      kind === "service"
                        ? "Например, ремонт смесителя"
                        : "Например, набор инструментов"
                    }
                    className={inputClass}
                  />
                </Field>
              </div>

              <Field
                label="Описание"
                required
                hint={`${description.length}/600`}
                error={errors.description}
                className="mt-3"
              >
                <textarea
                  value={description}
                  onChange={(event) => {
                    setDescription(event.target.value.slice(0, 600));
                    setErrors((prev) => ({ ...prev, description: "" }));
                  }}
                  placeholder={kind === "service" ? "Опишите услугу: что входит, как проходит работа, что важно знать клиенту." : "Опишите товар: состояние, комплектация, размеры, причину продажи."}
                  className="min-h-[132px] w-full resize-y rounded-xl border border-[#dcd9d3] bg-white px-3 py-2.5 text-[14px] leading-relaxed outline-none transition placeholder:text-[#a3a099] focus:border-[#9fbfae] focus:ring-2 focus:ring-[#1f4d36]/10"
                />
              </Field>
            </Section>

            <Section
              step={3}
              title="Стоимость"
              hint="Цена и единица расчёта."
            >
              <div className="mb-2"><CurrencySelect details /></div>
              <div className="grid gap-3 sm:grid-cols-[1fr_1fr]">
                <Field label="Цена" required error={errors.price}>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[15px] font-semibold text-[#8a877f]">
                      {fx.sign}
                    </span>
                    <input
                      value={price}
                      onChange={(event) => {
                        setPrice(event.target.value);
                        setErrors((prev) => ({ ...prev, price: "" }));
                      }}
                      inputMode="decimal"
                      placeholder="0"
                      className={cn(inputClass, "pl-7")}
                    />
                  </div>
                </Field>

                <Field label="Единица">
                  <div className="relative">
                    <select
                      value={unit}
                      onChange={(event) => setUnit(event.target.value)}
                      className={cn(inputClass, "appearance-none pr-9")}
                    >
                      {units.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a877f]" />
                  </div>
                </Field>
              </div>

              <div className="mt-3">
                <Toggle
                  checked={negotiable}
                  onChange={setNegotiable}
                  label="Возможен торг"
                />
              </div>
              <DraftComparison price={String(eur ?? "")} city={city}
                draft={{ id: listing?.id, kind: kind === "service" ? "service" : "goods", title, category, unit }} />
            </Section>

            <Section
              step={4}
              title="Локация и контакты"
              hint="Где вы работаете и как с вами связаться."
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Город" required error={errors.city}>
                  <div className="relative">
                    <select
                      value={city}
                      onChange={(event) => {
                        setCity(event.target.value);
                        setErrors((prev) => ({ ...prev, city: "" }));
                      }}
                      className={cn(
                        inputClass,
                        "appearance-none pr-9",
                        !city && "text-[#a3a099]",
                      )}
                    >
                      <option value="">Выберите город</option>
                      {regions.map(region => (
                        <optgroup key={region.id} label={region.label}>
                          {region.cities.map(item => (
                            <option key={item.value} value={item.label}>{item.label}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a877f]" />
                  </div>
                </Field>

                <Field label="Район / адрес" hint="необязательно">
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a3a099]" />
                    <input
                      value={district}
                      onChange={(event) => setDistrict(event.target.value)}
                      placeholder="Гермасойя, ул. Амафунтос"
                      className={cn(inputClass, "pl-9")}
                    />
                  </div>
                </Field>
              </div>

              <Field label="Телефон" required error={errors.phone} className="mt-3">
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a3a099]" />
                  <input
                    value={phone}
                    onChange={(event) => {
                      setPhone(event.target.value);
                      setErrors((prev) => ({ ...prev, phone: "" }));
                    }}
                    inputMode="tel"
                    placeholder="+357 99 123 456"
                    className={cn(inputClass, "pl-9")}
                  />
                </div>
              </Field>
            </Section>

            <Section
              step={5}
              title="Особенности"
              hint="Выберите всё, что подходит. Это влияет на фильтры."
            >
              <div className="flex flex-wrap gap-1.5">
                {features.map((feature) => {
                  const active = selectedFeatures.includes(feature);
                  return (
                    <button
                      key={feature}
                      type="button"
                      onClick={() => toggleFeature(feature)}
                      className={cn(
                        "inline-flex h-8 items-center gap-1 rounded-full border px-3 text-[11.5px] font-semibold transition",
                        active
                          ? "border-[#1f4d36] bg-[#e6efe9] text-[#1f4d36]"
                          : "border-[#dcd9d3] bg-white text-[#6b6861] hover:border-[#b9b5ad]",
                      )}
                    >
                      {active ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Plus className="h-3 w-3" />
                      )}
                      {feature}
                    </button>
                  );
                })}
              </div>
            </Section>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#eef3ef] px-3.5 py-3 text-[11.5px] leading-relaxed text-[#3f5a4a]">
            <Tag className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Подсказка: добавьте фото процесса, цену за конкретную услугу и
            гарантию — такие объявления получают больше откликов.
          </div>
        </div>
      </div>

      <div className="flex-none border-t border-[#e4e2dc] bg-white/95 px-4 py-3 backdrop-blur md:px-6">
        <div className="mx-auto max-w-3xl">
          {errors.form && (
            <p className="mb-2 rounded-xl bg-[#fdecea] px-3 py-2 text-[12px] text-[#b42318]">
              {errors.form}
            </p>
          )}
          <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={listing ? onClose : saveDraft}
            disabled={saving}
            className="h-11 rounded-xl border border-[#dcd9d3] bg-white px-4 text-[13px] font-semibold text-[#171717]"
          >
            {listing ? "Отмена" : draftSaved ? "Черновик сохранён" : "Сохранить черновик"}
          </button>
          <button
            type="button"
            onClick={() => void publish()}
            disabled={saving || uploading}
            className="h-11 flex-1 rounded-xl bg-[#1f4d36] text-[14px] font-semibold text-white shadow-[0_10px_20px_-12px_rgba(31,77,54,0.9)] transition hover:bg-[#173a29] disabled:opacity-60"
          >
            {saving ? "Сохраняем…" : uploading ? "Загружаем фото…" : listing ? "Сохранить изменения" : "Опубликовать объявление"}
          </button>
          </div>
        </div>
      </div>
    </div>
  );
}
