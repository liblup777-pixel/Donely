import { supabase } from "@/lib/supabase";

export type Draft = { id?: string; rent?: boolean } & (
  | { kind: "auto"; make: string; model: string; year: string }
  | { kind: "estate"; propertyType: string; rooms: string; area: string }
  | { kind: "service" | "goods"; title: string; category: string; unit: string }
);

const words = (s: string) => s.toLowerCase().split(/[^\p{L}\p{N}]+/u);
const ignored = new Set("для или под без при продам новый новая как услуги the and for".split(" "));
const normalize = (s: unknown) => String(s ?? "").toLowerCase().trim();
const area = (s: string) => /^\d{1,9}([.,]\d{1,3})?$/.test(s) ? Number(s.replace(",", ".")) : NaN;

export function ready(d: Draft) {
  if (d.kind === "auto") return d.make.trim() && d.model.trim() && /^\d{4}$/.test(d.year);
  if (d.kind === "estate") return area(d.area) > 0;
  return d.category && d.unit && d.title.trim();
}

// Mirror listing_price_comparison for unsaved drafts. Read only comparison fields.
export async function draftPrices(d: Draft, names: string[], signal: AbortSignal) {
  if (!supabase) throw new Error("Missing client");
  const terms = "title" in d ? words(d.title).filter(w => w.length >= 3 && !ignored.has(w)) : [];
  let count = 0, total = 0, min = Infinity, max = -Infinity;
  let cursor: string | undefined;
  for (;;) {
    let q = supabase.from("listings")
      .select("id,price,title,make:details->>make,model:details->>model,year:details->>year,area:details->>area")
      .eq("kind", d.kind).in("city", names).gt("price", 0).order("id").limit(500);
    q = d.rent ? q.eq("deal", "rent") : q.neq("deal", "rent");
    if (cursor) q = q.gt("id", cursor);
    if (d.id) q = q.neq("id", d.id);
    if (d.kind === "estate") q = q.eq("details->>propertyType", d.propertyType).eq("details->>rooms", d.rooms);
    if ("category" in d) q = q.eq("details->>category", d.category).eq("details->>unit", d.unit);
    const { data, error } = await q.abortSignal(signal);
    if (error || !data) throw error;
    for (const row of data) {
      if (d.kind === "auto") {
        if (normalize(row.make) !== normalize(d.make) || normalize(row.model) !== normalize(d.model)
          || !/^\d{4}$/.test(row.year) || Math.abs(Number(row.year) - Number(d.year)) > 2) continue;
      } else if (d.kind === "estate") {
        if (!(Math.abs(area(String(row.area)) / area(d.area) - 1) <= 0.25)) continue;
      } else if (!words(row.title).some(w => terms.includes(w))) continue;
      const price = Number(row.price);
      count++;
      total += price;
      min = Math.min(min, price);
      max = Math.max(max, price);
    }
    if (data.length < 500) break;
    cursor = data[data.length - 1].id;
  }
  return { count, min: count ? min : null, max: count ? max : null, avg: count ? total / count : null, price: null };
}
