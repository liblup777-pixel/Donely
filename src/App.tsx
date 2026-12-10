import { useEffect, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import {
  Building2,
  Car,
  MessageSquare,
  Search,
  User,
} from "lucide-react";

import { AccountScreen, type AccountRole } from "@/components/account-screen";
import { ChatsScreen } from "@/components/chats-screen";
import { MarketplaceScreen } from "@/components/marketplace-screen";
import { NotificationsScreen } from "@/components/notifications-screen";
import { ServiceSearch } from "@/components/service-search";
import { cn } from "@/lib/utils";

type Tab = "search" | "chats" | "cabinet" | "estate" | "auto";

const tabs: Array<{ id: Tab; label: string; icon: typeof Search }> = [
  { id: "search", label: "Поиск", icon: Search },
  { id: "chats", label: "Чаты", icon: MessageSquare },
  { id: "cabinet", label: "Кабинет", icon: User },
  { id: "estate", label: "Недвижимость", icon: Building2 },
  { id: "auto", label: "Авто", icon: Car },
];

export default function App() {
  const [tab, setTab] = useState<Tab>("search");
  const [role, setRole] = useState<AccountRole>("performer");
  const [navHidden, setNavHidden] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const isAccount = tab === "cabinet";
  const isMarket = tab === "estate" || tab === "auto";

  useEffect(() => {
    const lastPositions = new WeakMap<EventTarget, number>();

    const onScroll = (event: Event) => {
      const target = event.target;
      let y: number;

      if (target === document) {
        y = window.scrollY;
      } else if (target instanceof HTMLElement) {
        y = target.scrollTop;
      } else {
        return;
      }

      const last = lastPositions.get(target) ?? y;
      const delta = y - last;
      lastPositions.set(target, y);

      if (y <= 12) {
        setNavHidden(false);
        return;
      }
      if (Math.abs(delta) < 6) return;
      setNavHidden(delta > 0);
    };

    window.addEventListener("scroll", onScroll, {
      capture: true,
      passive: true,
    });
    return () => window.removeEventListener("scroll", onScroll, true);
  }, []);

  useEffect(() => {
    setNavHidden(false);
  }, [tab]);

  const go = (next: Tab) => {
    if (next === "chats") setRole("client");
    setTab(next);
    setNotificationsOpen(false);
    setNavHidden(false);
    if (next === "search") window.scrollTo({ top: 0, behavior: "smooth" });
    else window.scrollTo({ top: 0 });
  };

  const openNotifications = () => {
    setNotificationsOpen(true);
    setNavHidden(true);
    window.scrollTo({ top: 0 });
  };

  const closeNotifications = () => {
    setNotificationsOpen(false);
    setNavHidden(false);
  };

  return (
    <main
      className={cn(
        "min-h-screen",
        tab === "search" ? "bg-background" : "bg-[#f2f2ef]"
      )}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          initial={{ opacity: 0, filter: "blur(5px)" }}
          animate={{ opacity: 1, filter: "blur(0px)" }}
          exit={{ opacity: 0, filter: "blur(5px)" }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        >
          {tab === "search" && (
            <div className="pb-24">
              <ServiceSearch
                onOpenCabinet={() => go("cabinet")}
                onOpenNotifications={openNotifications}
              />
            </div>
          )}

          {tab === "chats" && <ChatsScreen onClose={() => go("search")} />}

          {isAccount && (
            <AccountScreen
              role={role}
              onRoleChange={setRole}
              onSearch={() => go("search")}
              onOpenNotifications={openNotifications}
            />
          )}

          {isMarket && (
            <MarketplaceScreen
              kind={tab === "estate" ? "estate" : "auto"}
              onClose={() => go("search")}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {notificationsOpen && (
        <div className="fixed inset-0 z-[70] overflow-y-auto bg-[#f2f2ef]">
          <NotificationsScreen onClose={closeNotifications} />
        </div>
      )}

      <LayoutGroup>
        <nav
          aria-label="Навигация"
          aria-hidden={navHidden || undefined}
          className={cn(
            "fixed bottom-[max(12px,env(safe-area-inset-bottom))] left-1/2 z-40 flex w-[min(640px,calc(100%-16px))] -translate-x-1/2 gap-0 rounded-[22px] border bg-white p-1 shadow-[0_12px_34px_rgba(0,0,0,0.16)] transition-[transform,opacity] duration-300 ease-out min-[420px]:w-[min(640px,calc(100%-24px))] min-[420px]:p-1.5",
            navHidden
              ? "pointer-events-none translate-y-[140%] opacity-0"
              : "translate-y-0 opacity-100"
          )}
        >
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id && !notificationsOpen;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                tabIndex={navHidden ? -1 : 0}
                className={cn(
                  "relative flex h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0 rounded-2xl px-0.5 text-[8px] font-semibold transition-colors min-[720px]:h-11 min-[720px]:flex-row min-[720px]:gap-1 min-[720px]:px-1 min-[720px]:text-[10.5px]",
                  active
                    ? "text-white"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="active-tab-pill"
                    aria-hidden
                    transition={{
                      type: "spring",
                      stiffness: 350,
                      damping: 30,
                      mass: 1,
                    }}
                    className="absolute inset-0 rounded-2xl bg-[#1f4d36] shadow-sm"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1">
                  <Icon className="h-3.5 w-3.5 shrink-0 min-[720px]:h-4 min-[720px]:w-4" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </span>
              </button>
            );
          })}
        </nav>
      </LayoutGroup>
    </main>
  );
}
