import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Heart } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { countActivity } from "@/lib/activity";
import { AuthModal } from "./auth-modal";

// Cards mounted together share one lookup per page of IDs.
type Result = boolean | "error";
const batches = new Map<string, Map<string, ((value: Result) => void)[]>>();
function lookup(owner: string, id: string, receive: (value: Result) => void) {
  let batch = batches.get(owner);
  if (!batch) {
    const group = new Map<string, ((value: Result) => void)[]>();
    batch = group;
    batches.set(owner, group);
    queueMicrotask(async () => {
      batches.delete(owner);
      if (!supabase) return;
      const ids = Array.from(group.keys());
      for (let i = 0; i < ids.length; i += 50) {
        const page = ids.slice(i, i + 50);
        const { data, error } = await supabase.from("favorites").select("listing_id")
          .eq("owner_id", owner).in("listing_id", page);
        const saved = new Set(data?.map(row => row.listing_id));
        for (const key of page) group.get(key)?.forEach(fn => fn(error ? "error" : saved.has(key)));
      }
    });
  }
  batch.set(id, [...(batch.get(id) ?? []), receive]);
}

export function FavoriteButton({ id }: { id: string }) {
  const { user } = useAuth();
  const [auth, setAuth] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<Result | null>(null);
  const [retry, refresh] = useState(0);
  useEffect(() => {
    if (!user) { setSaved(false); return; }
    let active = true;
    function reload() {
      if (!user) return;
      setSaved(null);
      lookup(user.id, id, result => { if (active) setSaved(result); });
    }
    reload();
    window.addEventListener("donely:favorites", reload);
    return () => { active = false; window.removeEventListener("donely:favorites", reload); };
  }, [user?.id, id, retry]);

  async function toggle() {
    if (!user) return setAuth(true);
    if (!supabase || busy || saved === null) return;
    if (saved === "error") return refresh(n => n + 1);
    setBusy(true);
    try {
      const table = supabase.from("favorites");
      const { error } = await (saved
        ? table.delete().eq("listing_id", id).eq("owner_id", user.id)
        : table.insert({ listing_id: id }));
      if (error) throw error;
      if (!saved) countActivity("favorite");
      window.dispatchEvent(new Event("donely:favorites"));
    } catch {
      setSaved("error");
    } finally { setBusy(false); }
  }

  const label = saved === "error" ? "Не удалось загрузить избранное" : saved ? "В избранном" : "В избранное";
  return (
    <div className="absolute right-2 top-2 z-10" onClick={e => e.stopPropagation()}
      onPointerDown={e => e.stopPropagation()} onTouchStart={e => e.stopPropagation()}>
      <button type="button" aria-label={label} title={label} aria-pressed={saved === true}
        aria-busy={busy || saved === null} onClick={toggle}
        className="grid size-10 place-items-center rounded-full bg-white/95 text-stone-800 shadow-md transition-transform active:scale-90">
        {saved === "error" ? <span className="font-bold text-red-600">!</span> :
          <Heart size={21} className={saved ? "fill-current text-[#db435c]" : ""} />}
      </button>
      {auth && createPortal(<AuthModal open onClose={() => setAuth(false)} />, document.body)}
    </div>
  );
}
