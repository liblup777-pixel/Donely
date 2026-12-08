import { useState } from "react";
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
import { ServiceSearch } from "@/components/service-search";
import { cn } from "@/lib/utils";

type Tab = "search" | "chats" | "cabinet" | "estate" | "auto";

const tabs: Array<{ id: Tab; label: string; icon: typeof Search }> = [
  { id: "search", label: "Поиск", icon: Search },
  { id: "chats", label: "Чаты", icon: MessageSquare },
  { id: "cabinet", label: "Кабинет", icon: User },
  { id: "estate", label: "Жильё", icon: Building2 },
  { id: "auto", label: "Авто", icon: Car },
];

export default function App() {
  const [tab, setTab] = useState<Tab>("search");
  const [role, setRole] = useState<AccountRole>("performer");

  const isAccount = tab === "cabinet";
  const isMarket = tab === "estate" || tab === "auto";

  const go = (next: Tab) => {
    if (next === "chats") setRole("client");
    setTab(next);
    if (next === "search") window.scrollTo({ top: 0, behavior: "smooth" });
    else window.scrollTo({ top: 0 });
  };

  return (
    <main
      className={cn(
        "min-h-screen",
        tab === "search" ? "bg-background" : "bg-[#f2f2ef]"
      )}
    >
      {tab === "search" && (
        <div className="pb-24">
          <ServiceSearch />
        </div>
      )}

      {tab === "chats" && <ChatsScreen onClose={() => go("search")} />}

      {isAccount && (
        <AccountScreen
          role={role}
          onRoleChange={setRole}
          onSearch={() => go("search")}
        />
      )}

      {isMarket && (
        <MarketplaceScreen
          kind={tab === "estate" ? "estate" : "auto"}
          onClose={() => go("search")}
        />
      )}

      <nav
        aria-label="Навигация"
        className="fixed bottom-3 left-1/2 z-40 flex w-[min(540px,calc(100%-24px))] -translate-x-1/2 gap-1 rounded-[22px] border bg-white p-1.5 shadow-[0_12px_34px_rgba(0,0,0,0.16)]"
      >
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => go(item.id)}
              className={cn(
                "flex h-11 flex-1 items-center justify-center gap-1 rounded-2xl px-1 text-[11.5px] font-semibold transition",
                active
                  ? "bg-[#1f4d36] text-white"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </nav>
    </main>
  );
}
