import { useCurrency } from "@/lib/currency";
import { thumbnail } from "@/lib/thumbnail";
import { invalidateFeed } from "@/lib/listing-feed";
import { useState } from "react";
import { Eye, ImageIcon, MessageCircle, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { ListingForm } from "@/components/listing-form";
import { SellCarForm } from "@/components/sell-car-form";
import { SellListingForm } from "@/components/sell-listing-form";
import { findCity, locationLabel } from "@/lib/locations";
import { supabase, type ListingRow } from "@/lib/supabase";

export type OwnedListing = ListingRow & { views: number; responses: number };

const labels = { goods: "Товар", service: "Услуга", auto: "Авто", estate: "Недвижимость" };

export function MyListings({ items, ownerId, refresh }: {
  items: OwnedListing[];
  ownerId: string;
  refresh: () => void;
}) {
  const fx = useCurrency();
  const [editing, setEditing] = useState<OwnedListing | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function remove(id: string) {
    if (!supabase || busy || confirmId !== id) return;
    setBusy(true);
    setFailed(false);
    const { error } = await supabase.from("listings").delete()
      .eq("id", id).eq("owner_id", ownerId).select("id").single();
    setBusy(false);
    if (error) {
      setFailed(true);
      return;
    }
    invalidateFeed();
    setConfirmId(null);
    refresh();
  }

  function saved() {
    setEditing(null);
    refresh();
  }

  const close = () => setEditing(null);
  const MarketForm = editing?.kind === "auto" ? SellCarForm : SellListingForm;
  const city = editing ? findCity(editing.city) : undefined;

  return (
    <section className="mt-4 rounded-2xl border border-[#eae8e3] bg-white p-3.5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold tracking-tight">Мои объявления</h2>
        <button type="button" disabled={busy} onClick={refresh} aria-label="Обновить" className="rounded-full bg-[#f7f6f2] p-2 text-[#1f4d36]">
          <RefreshCw size={16} />
        </button>
      </div>
      {!items.length && <p className="mt-2 text-sm text-[#77746d]">Пока нет объявлений</p>}
      <ul className="divide-y divide-[#eae8e3]">
        {items.map(item => (
          <li key={item.id} className="py-3 last:pb-0">
            <div className="flex items-center gap-3">
              {item.photos?.[0] ? (
                <img alt="" loading="lazy" src={thumbnail(item.photos[0])} onError={e => { if (e.currentTarget.getAttribute("src") !== item.photos![0]) e.currentTarget.src = item.photos![0]!; }} className="h-16 w-16 shrink-0 rounded-xl object-cover" />
              ) : (
                <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-[#f7f6f2]"><ImageIcon /></div>
              )}
              <div className="min-w-0 flex-1">
                <h3 className="break-words text-sm font-bold"><a className="hover:underline" href={"/?listing=" + encodeURIComponent(item.id)}>{item.title}</a></h3>
                <div className="text-xs text-[#77746d]">{labels[item.kind]} · {locationLabel(item.city)}</div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                  {item.price != null && <b>{fx.money(item.price)}</b>}
                  <span title="Просмотры"><Eye className="inline h-4 w-4" /> {item.views}</span>
                  <span title="Контакты"><MessageCircle className="inline h-4 w-4" /> {item.responses}</span>
                </div>
              </div>
            </div>
            {confirmId === item.id ? (
              <div className="mt-2 rounded-xl bg-[#fff4f1] p-3 text-xs">
                <p className="font-semibold">Удалить объявление без возможности восстановления?</p>
                {failed && <p role="alert" className="mt-2 text-[#b42318]">Не удалось удалить объявление. Обновите список и попробуйте снова.</p>}
                <div className="mt-2 flex gap-3">
                  <button disabled={busy} className="rounded-lg bg-[#b42318] px-3 py-2 text-white" onClick={() => void remove(item.id)}>
                    {busy ? "Удаляем…" : "Удалить навсегда"}
                  </button>
                  <button disabled={busy} onClick={() => setConfirmId(null)}>Отмена</button>
                  {failed && <button onClick={refresh}>Обновить</button>}
                </div>
              </div>
            ) : (
              <div className="mt-2 flex gap-2 text-xs font-semibold">
                <button disabled={busy} className="flex items-center gap-1.5 rounded-xl bg-[#e6efe9] px-3 py-2.5 text-[#1f4d36]" onClick={() => {
                  setConfirmId(null);
                  setEditing(item);
                }}>
                  <Pencil size={14} /> Редактировать
                </button>
                <button disabled={busy} className="flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-[#b42318]" onClick={() => {
                  setConfirmId(item.id);
                  setFailed(false);
                }}>
                  <Trash2 size={14} /> Удалить
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {editing && (editing.kind === "service" || editing.kind === "goods" ? (
        <ListingForm listing={editing} initialKind={editing.kind === "service" ? "service" : "product"} onClose={close} onPublished={saved} />
      ) : (
        <div className="fixed inset-0 z-[80] overflow-y-auto overscroll-contain bg-[#f2f2ef] px-4 pb-16" role="dialog" aria-modal="true" aria-label="Редактирование объявления">
          <div className="mx-auto max-w-2xl">
            <MarketForm listing={editing} defaultCity={city?.value ?? editing.city} onPublished={saved} onCancel={close} />
          </div>
        </div>
      ))}
    </section>
  );
}
