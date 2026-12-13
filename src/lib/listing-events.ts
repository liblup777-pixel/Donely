import { supabase } from "@/lib/supabase";

const viewKey = (listingId: string) => `donely:viewed:${listingId}`;

/**
 * Records an opening of the listing page. Counted once per browser session
 * per listing, so refreshing or going back does not inflate the number.
 */
export async function trackListingView(listingId: string) {
  if (!supabase) return;
  try {
    if (sessionStorage.getItem(viewKey(listingId))) return;
    sessionStorage.setItem(viewKey(listingId), "1");
  } catch {
    // sessionStorage can be unavailable (private mode) — still count the view
  }
  await supabase.rpc("track_listing_event", {
    p_listing_id: listingId,
    p_kind: "view",
  });
}

/** Records a tap on "Написать" for the listing. */
export async function trackListingContact(listingId: string) {
  if (!supabase) return;
  await supabase.rpc("track_listing_event", {
    p_listing_id: listingId,
    p_kind: "contact",
  });
}
