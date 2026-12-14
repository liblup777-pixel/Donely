import { formatEUR, useAmount, CurrencySelect } from "@/lib/currency";
"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, X } from "lucide-react";

import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
}

export function describePrice(min: number | null, max: number | null) {
  if (min === null && max === null) return "Любая цена";
  if (min !== null && max !== null) return `${formatEUR(min)}–${formatEUR(max)}`;
  if (min !== null) return `от ${formatEUR(min)}`;
  return `до ${formatEUR(max!)}`;
}

const overlayMotion = {
  hidden: { opacity: 0, backdropFilter: "blur(0px)" },
  visible: { opacity: 1, backdropFilter: "blur(4px)" },
};

const panelMotion = {
  hidden: { opacity: 0, scale: 0.94, y: 16 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 420, damping: 34, mass: 0.9 },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: 10,
    transition: { duration: 0.16, ease: "easeIn" as const },
  },
};

function ModalShell({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.classList.add("overflow-hidden");
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("overflow-hidden");
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center">
          <motion.div
            className="absolute inset-0 bg-black/25"
            variants={overlayMotion}
            initial="hidden"
            animate="visible"
            exit="hidden"
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="relative w-full max-w-[380px] max-h-[90dvh] overflow-y-auto rounded-t-[26px] border border-white/70 bg-[#f9f9f7]/95 shadow-[0_24px_70px_rgba(0,0,0,0.22)] backdrop-blur-2xl sm:rounded-[24px]"
            variants={panelMotion}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <div className="flex items-center justify-between px-4 pb-1 pt-3.5">
              <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#8a877f]">
                {title}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть"
                className="grid h-7 w-7 place-items-center rounded-full bg-black/[0.06] text-[#6b6861] transition active:scale-95"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function OptionRow({
  label,
  active,
  index,
  onClick,
}: {
  label: string;
  active: boolean;
  index: number;
  onClick: () => void;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.03 + index * 0.022, duration: 0.22, ease: "easeOut" }}
      className={cn(
        "flex h-11 w-full items-center justify-between rounded-[12px] px-3 text-left text-[14px] transition-colors",
        active
          ? "bg-[#1f4d36]/[0.08] font-semibold text-[#1f4d36]"
          : "text-[#2b2925] hover:bg-black/[0.045] active:bg-black/[0.07]"
      )}
    >
      <span className="truncate">{label}</span>
      <AnimatePresence>
        {active && (
          <motion.span
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
          >
            <Check className="h-4 w-4" strokeWidth={2.4} />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

interface AppleSelectProps {
  ariaLabel: string;
  title: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  className?: string;
}

export function AppleSelect({
  ariaLabel,
  title,
  value,
  options,
  onChange,
  className,
}: AppleSelectProps) {
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.value === value) ?? options[0];

  return (
    <>
      <button
        type="button"
        aria-label={ariaLabel}
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#e2dfd8] bg-white px-2.5 text-[13px] font-medium text-[#4b4842] transition active:scale-[0.98]",
          className
        )}
      >
        <span className="max-w-[150px] truncate">{current?.label}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#8a877f]" />
      </button>

      <ModalShell open={open} title={title} onClose={() => setOpen(false)}>
        <div className="max-h-[min(60vh,420px)] overflow-y-auto px-2 pb-3">
          {options.map((option, index) => (
            <OptionRow
              key={option.value}
              label={option.label}
              active={option.value === value}
              index={index}
              onClick={() => {
                onChange(option.value);
                setOpen(false);
              }}
            />
          ))}
        </div>
      </ModalShell>
    </>
  );
}

interface PriceSelectProps {
  min: number | null;
  max: number | null;
  presets: SelectOption[];
  onChange: (patch: { minPrice: number | null; maxPrice: number | null }) => void;
  className?: string;
}

export function PriceSelect({
  min,
  max,
  presets,
  onChange,
  className,
}: PriceSelectProps) {
  const [open, setOpen] = useState(false);
  const low = useAmount(min);
  const high = useAmount(max);
  const fromRef = useRef<HTMLInputElement>(null);

  const openModal = () => {
    low.reset(min);
    high.reset(max);
    setOpen(true);
    setTimeout(() => fromRef.current?.focus(), 180);
  };

  const applyCustom = () => {
    let nextMin = low.eur;
    let nextMax = high.eur;
    if (nextMin !== null && Number.isNaN(nextMin)) nextMin = null;
    if (nextMax !== null && Number.isNaN(nextMax)) nextMax = null;
    if (nextMin !== null && nextMax !== null && nextMin > nextMax) {
      [nextMin, nextMax] = [nextMax, nextMin];
    }
    onChange({ minPrice: nextMin, maxPrice: nextMax });
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        aria-label="Цена"
        onClick={openModal}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#e2dfd8] bg-white px-2.5 text-[13px] font-medium text-[#4b4842] transition active:scale-[0.98]",
          className
        )}
      >
        <span className="max-w-[150px] truncate">{describePrice(min, max)}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#8a877f]" />
      </button>

      <ModalShell open={open} title="Цена" onClose={() => setOpen(false)}>
        <div className="px-4 pb-1">
          <div className="mb-2"><CurrencySelect details /></div>
          <div className="flex items-center gap-2">
            <label className="flex h-10 flex-1 items-center gap-1.5 rounded-[12px] border border-[#e2dfd8] bg-white px-3 focus-within:border-[#1f4d36]">
              <span className="text-[12px] font-medium text-[#8a877f]">от</span>
              <input
                ref={fromRef}
                inputMode="decimal"
                value={low.value}
                onChange={(event) =>
                  low.change(event.target.value)
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") applyCustom();
                }}
                placeholder="0"
                className="w-full bg-transparent text-[14px] outline-none placeholder:text-[#b9b6af]"
              />
              <span className="text-[13px] text-[#8a877f]">{low.fx.sign}</span>
            </label>
            <span className="text-[#b9b6af]">—</span>
            <label className="flex h-10 flex-1 items-center gap-1.5 rounded-[12px] border border-[#e2dfd8] bg-white px-3 focus-within:border-[#1f4d36]">
              <span className="text-[12px] font-medium text-[#8a877f]">до</span>
              <input
                inputMode="decimal"
                value={high.value}
                onChange={(event) =>
                  high.change(event.target.value)
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") applyCustom();
                }}
                placeholder="∞"
                className="w-full bg-transparent text-[14px] outline-none placeholder:text-[#b9b6af]"
              />
              <span className="text-[13px] text-[#8a877f]">{low.fx.sign}</span>
            </label>
          </div>
          <motion.button
            type="button"
            onClick={applyCustom}
            whileTap={{ scale: 0.98 }}
            className="mt-2 h-10 w-full rounded-[12px] bg-[#1f4d36] text-[13.5px] font-semibold text-white"
          >
            Применить диапазон
          </motion.button>
        </div>

        <div className="mx-4 my-2 h-px bg-black/[0.07]" />

        <div className="max-h-[240px] overflow-y-auto px-2 pb-3">
          {presets.map((preset, index) => {
            const presetMin = preset.value ? Number(preset.value) : null;
            const active =
              preset.value === ""
                ? min === null && max === null
                : min === null && max === presetMin;
            return (
              <OptionRow
                key={preset.value || "any"}
                label={presetMin === null ? preset.label : describePrice(null,presetMin)}
                active={active}
                index={index}
                onClick={() => {
                  onChange({
                    minPrice: null,
                    maxPrice: preset.value ? Number(preset.value) : null,
                  });
                  setOpen(false);
                }}
              />
            );
          })}
        </div>
      </ModalShell>
    </>
  );
}
