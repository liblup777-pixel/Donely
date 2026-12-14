import { formatUSD } from "@/lib/currency";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "./auth";
import { supabase } from "./supabase";
export const planNames = {
  basic: "Базовый",
  business: "Business",
  premium: "Premium",
};
export type Tier = keyof typeof planNames;
export const planCents: Record<Tier, number> = {
  basic: 99,
  business: 999,
  premium: 4999,
};
export function planPrice(plan: Tier, percent = 0) {
  const cents = Math.round((planCents[plan] * (100 - percent)) / 100);
  return formatUSD(cents / 100);
}
export type Discount = {
  plan: Tier;
  percent: number;
  days: number;
  expires: string | null;
};
export function discountTerm(d: Discount) {
  return d.expires
    ? "до " + new Date(d.expires).toLocaleString("ru-RU")
    : d.days + " дн. с запуска оплаты";
}
type Access = {
  discounts: Discount[];
  plan: Tier;
  gift: Tier | null;
  expires: string | null;
  refreshAt: string | null;
};
const beta: Access = {
  discounts: [],
  plan: "business",
  gift: null,
  expires: null,
  refreshAt: null,
};
const context = createContext(beta);
export function usePlan() {
  return useContext(context);
}
export function PlanProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const id = user?.id;
  const [state, set] = useState<{ id: string; access: Access }>();
  useEffect(() => {
    if (!id || !supabase) return;
    const db = supabase;
    let timer: number,
      version = 0;
    async function reload() {
      const current = ++version;
      const { data, error } = await db.rpc("my_plan");
      if (current !== version) return;
      window.clearTimeout(timer);
      if (data && !error) set({ id: id!, access: { ...beta, ...data } });
      const until = data?.refreshAt
        ? Date.parse(data.refreshAt) - Date.now()
        : Infinity;
      timer = window.setTimeout(
        () => {
          if (!document.hidden) void reload();
        },
        Math.max(5000, Math.min(until + 1000, 300000)),
      );
    }
    const wake = () => {
      if (!document.hidden) void reload();
    };
    void reload();
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("focus", wake);
    return () => {
      version++;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("focus", wake);
    };
  }, [id]);
  return (
    <context.Provider value={state && state.id === id ? state.access : beta}>
      {children}
    </context.Provider>
  );
}
