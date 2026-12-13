import { invalidateFeed } from "./listing-feed";
import { supabase, type ListingRow } from "@/lib/supabase";

type ListingInput = Omit<ListingRow, "id" | "created_at">;

export async function saveListing(input: ListingInput, original?: ListingRow) {
  if (!supabase || !input.owner_id) {
    return { error: { message: "Войдите в аккаунт." } };
  }
  if (!original) {
    const result = await supabase.from("listings").insert(input);
    if (!result.error) invalidateFeed();
    return result;
  }

  const { owner_id, title, city, address, price, description, photos } = input;
  const result = await supabase
    .from("listings")
    .update({
      title, city, address, price, description, photos,
      details: { ...original.details, ...input.details },
      contacts: { ...original.contacts, ...input.contacts },
    })
    .eq("id", original.id)
    .eq("owner_id", owner_id)
    .select("id")
    .single();
  if (!result.error) invalidateFeed();
  return result;
}

export function contactChannelsFor(listing?: ListingRow) {
  const saved = listing?.contacts?.channels;
  const selected = Array.isArray(saved) ? saved : ["phone", "whatsapp"];
  return {
    phone: selected.includes("phone"),
    whatsapp: selected.includes("whatsapp"),
    telegram: selected.includes("telegram"),
    email: selected.includes("email"),
  };
}
