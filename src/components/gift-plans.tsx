import { useLanguage } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  planNames,
  planPrice,
  discountTerm,
  type Discount,
  type Tier,
} from "@/lib/plan";
type Gift = { id: string; email: string } & (
  Discount | { plan: Tier; expires: string; percent?: never }
);
const button =
  "rounded-xl bg-[#204c39] px-4 py-3 text-sm font-bold text-white disabled:opacity-50";
const input = "mt-1 w-full min-w-0 rounded-xl border bg-white p-3 text-base";
export function GiftPlans() {
  const [discount, setDiscount] = useState(false);
  return (
    <section className="space-y-5 rounded-2xl bg-white p-5">
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-stone-100 p-1 text-sm font-bold">
        {["Бесплатный доступ", "Скидка на покупку"].map((label, i) => (
          <button
            key={label}
            aria-pressed={discount === !!i}
            className="rounded-lg px-2 py-3 aria-pressed:bg-[#204c39] aria-pressed:text-white"
            onClick={() => setDiscount(!!i)}
          >
            {label}
          </button>
        ))}
      </div>
      <GiftForm key={String(discount)} discount={discount} />
    </section>
  );
}
function GiftForm({ discount }: { discount: boolean }) {
  const { t } = useLanguage();
  const [percent, setPercent] = useState("25");
  const [email, setEmail] = useState("");
  const [plan, setPlan] = useState<Tier>("premium");
  const [days, setDays] = useState("30");
  const [rows, setRows] = useState<Gift[]>([]);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("");
  async function run(action: "load" | "give" | "cancel", gift?: Gift) {
    if (!supabase) return;
    if (
      action === "give" &&
      !confirm(
        (discount
          ? t("Подарить скидку") + " " + percent + t("% на первый месяц") + " "
          : t("Выдать") + " ") +
          t(planNames[plan]) +
          " " + t("на") + " " +
          days +
          " " + t("дн. для") + " " +
          email.trim() +
          (discount
            ? t("? Предыдущая скидка на этот тариф будет заменена.")
            : t("? Текущий подарок этого аккаунта будет заменён.")),
      )
    )
      return;
    if (
      gift &&
      !confirm(
        (discount ? t("Отозвать скидку на") + " " : t("Отозвать") + " ") +
          t(planNames[gift.plan]) +
          " " + t("у") + " " +
          gift.email +
          "?",
      )
    )
      return;
    setBusy(true);
    setMessage("");
    const { data, error } = await supabase.rpc(
      discount ? "manage_discounts" : "manage_gifts",
      gift
        ? { cancel_id: gift.id }
        : action === "give"
          ? {
              target_email: email.trim(),
              tier: plan,
              duration_days: Number(days),
              ...(discount ? { discount_percent: Number(percent) } : {}),
            }
          : {},
    );
    setBusy(false);
    if (error || !Array.isArray(data)) {
      setMessage(
        error?.message === "account_missing"
          ? "Нет активного аккаунта с подтверждённой почтой. Проверьте адрес."
          : "Не удалось выполнить запрос. Обновите список и повторите.",
      );
      return;
    }
    setRows(data);
    if (action === "give") {
      setEmail("");
      setMessage(discount ? "Скидка назначена" : "Бесплатный доступ выдан");
    }
    if (gift) setMessage(discount ? "Скидка отозвана" : "Подарок отозван");
  }
  useEffect(() => {
    void run("load");
  }, []);
  return (
    <>
      {discount ? (
        <p className="text-sm text-stone-600">
          Скидка действует один раз на первый месяц выбранного тарифа. Срок
          начнётся с запуска оплаты. Бесплатный доступ сохранится.
        </p>
      ) : (
        <p className="text-sm text-stone-600">
          Сейчас у всех бесплатно действует Business. Базовый и Business
          сохраняются на выбранный срок. Базовый не снижает текущие возможности.
          Premium снимает лимиты на количество объявлений и фото. Командный
          доступ, бустинг и срочные бейджи пока недоступны.
        </p>
      )}
      <form
        className="grid gap-3 text-sm sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) void run("give");
        }}
      >
        <label className="min-w-0 sm:col-span-2">
          Почта аккаунта
          <input
            required
            type="email"
            autoComplete="off"
            className={input}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Тариф
          <select
            className={input}
            value={plan}
            onChange={(e) => setPlan(e.target.value as Tier)}
          >
            {Object.entries(planNames).map(([v, n]) => (
              <option key={v} value={v}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label>
          Срок в днях
          <input
            className={input}
            type="number"
            min="1"
            max="3650"
            required
            value={days}
            onChange={(e) => setDays(e.target.value)}
          />
        </label>
        {discount && (
          <>
            <label>
              Скидка, %
              <input
                required
                type="number"
                min="1"
                max="99"
                className={input}
                value={percent}
                onChange={(e) => setPercent(e.target.value)}
              />
            </label>
            {Number.isInteger(+percent) && +percent > 0 && +percent < 100 && (
              <div className="self-end rounded-xl bg-[#edf4ef] p-3 text-[#204c39]">
                Первый месяц <s>{planPrice(plan)}</s>{" "}
                <b>{planPrice(plan, +percent)}</b>
              </div>
            )}
          </>
        )}
        <button disabled={busy} className={button + " sm:col-span-2"}>
          {discount ? "Подарить скидку" : "Выдать бесплатно"}
        </button>
      </form>
      <p role="status" className="text-sm">
        {busy ? "Загрузка…" : message}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">
          {discount ? "Назначенные скидки" : "Активные подарки"} · {rows.length}
        </h3>
        <button
          className="text-sm underline"
          disabled={busy}
          onClick={() => void run("load")}
        >
          Обновить
        </button>
      </div>
      {rows.map((g) => (
        <div
          key={g.id}
          className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm"
        >
          <div className="min-w-0">
            <b className="break-all">{g.email}</b>
            <p>
              {planNames[g.plan]} ·{" "}
              {g.percent !== undefined
                ? "−" + g.percent + "% · " + discountTerm(g)
                : "до " + new Date(g.expires).toLocaleString("ru-RU")}
            </p>
          </div>
          <button
            disabled={busy}
            className="rounded-xl bg-red-50 px-3 py-2 text-red-700"
            onClick={() => void run("cancel", g)}
          >
            Отозвать
          </button>
        </div>
      ))}
    </>
  );
}
