import { supabase } from "@/lib/supabase";

export type ChatTarget =
  | { chatId: string; messageId?: string }
  | { listingId: string };

export async function startChat(listingId: string, text: string): Promise<ChatTarget> {
  if (!supabase) throw new Error("Нет подключения к Donely.");
  const { data, error, status } = await supabase.rpc("send_listing_message", {
    p_listing_id: listingId,
    p_text: text.trim(),
  });
  if (error || typeof data !== "string" || !data) {
    if (status === 401 || status === 403) throw new Error("Войдите в аккаунт заново.");
    if (error?.message === "listing_unavailable") throw new Error("Объявление больше недоступно.");
    if (error?.message === "own_listing") throw new Error("Это ваше объявление.");
    throw new Error("Не удалось подтвердить отправку. Проверьте чаты и соединение.");
  }
  return { chatId: data };
}
