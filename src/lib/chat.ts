import { supabase } from "@/lib/supabase";

export interface ChatTarget {
  chatId?: string;
  name: string;
  service: string;
  message?: string;
}

interface StartChatArgs {
  userId: string;
  peerId: string | null;
  listingId?: string | null;
  listingTitle: string;
  peerName?: string | null;
  message?: string;
  city?: string;
}

/**
 * Deterministic id keeps both sides of the conversation in the same row:
 * the buyer and the owner open the same chat even though each of them
 * created it from their own account.
 */
function chatIdFor(a: string, b: string | null, listingId?: string | null) {
  const pair = [a, b ?? "guest"].sort().join("_");
  return `chat_${pair}_${listingId ?? "direct"}`;
}

/**
 * Creates (or reuses) a real two-sided conversation and writes the first
 * message. Returns the chat id that the chat screen should open.
 */
export async function startChat({
  userId,
  peerId,
  listingId,
  listingTitle,
  peerName,
  message,
  city,
}: StartChatArgs): Promise<string> {
  const id = chatIdFor(userId, peerId, listingId);
  if (!supabase) return id;

  const { data: existing } = await supabase
    .from("chats")
    .select("id")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    await supabase.from("chats").insert({
      id,
      owner_id: userId,
      peer_id: peerId,
      listing_id: listingId ?? null,
      initials: (peerName ?? "D")
        .split(" ")
        .map((part) => part[0])
        .filter(Boolean)
        .join("")
        .slice(0, 2)
        .toUpperCase() || "D",
      name: peerName?.trim() || "Автор объявления",
      service: listingTitle,
      subject: listingTitle,
      city: city || "Лимассол",
      status: "open",
      tags: [listingTitle],
      unread: 0,
      updated_at: new Date().toISOString(),
    });
  }

  const text = message?.trim();
  if (text) {
    await supabase.from("messages").insert({
      chat_id: id,
      sender_id: userId,
      out: true,
      text,
      read: false,
    });
    await supabase
      .from("chats")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", id);
  }

  return id;
}
