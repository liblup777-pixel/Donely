import { useState } from "react";
import { X } from "lucide-react";
import { ListingOverlay } from "./ui/listing-overlay";
import { SellCarForm } from "./sell-car-form";
import { SellListingForm } from "./sell-listing-form";
import { defaultLocation, findCity } from "@/lib/locations";

export function MarketPost({ kind, city, onClose, onPublished }: {
  kind: "estate" | "auto";
  city: string;
  onClose: () => void;
  onPublished: () => void;
}) {
  const [deal, setDeal] = useState<"sell" | "rent">("sell");
  const Form = kind === "estate" ? SellListingForm : SellCarForm;
  const title = kind === "estate" ? "Недвижимость" : "Авто";
  return (
    <ListingOverlay title={title} onClose={onClose}>
      <div className="mx-auto max-w-[44rem]">
        <header className="sticky top-0 z-10 bg-[#f2f2ef]">
          <div className="flex items-center justify-between gap-2 px-4 py-3">
            <h2 className="text-xl font-bold">{title}</h2>
            <button type="button" className="grid size-10 place-items-center rounded-full bg-white" aria-label="Закрыть" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </header>
        <div className="px-4 pb-20">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#e6e5df] p-1">
            {(["sell", "rent"] as const).map(value => (
              <button key={value} type="button" aria-pressed={deal === value}
                className="min-h-10 rounded-lg text-sm font-semibold aria-pressed:bg-[#1f4d36] aria-pressed:text-white"
                onClick={() => setDeal(value)}>
                {value === "sell" ? "Продажа" : "Аренда"}
              </button>
            ))}
          </div>
          <Form defaultCity={findCity(city)?.value ?? defaultLocation} deal={deal} onPublished={onPublished} />
        </div>
      </div>
    </ListingOverlay>
  );
}
