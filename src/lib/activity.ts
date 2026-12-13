import { supabase } from "./supabase";

export function countActivity(action: string) {
  if (navigator.doNotTrack === "1" || !import.meta.env.PROD) return;
  void supabase?.rpc("count_activity", { action }).then(() => undefined, () => undefined);
}
