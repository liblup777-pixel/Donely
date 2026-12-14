import { standalone } from "./lib/home-login";
import { supabase, type ListingRow } from "@/lib/supabase";
import { countActivity } from "@/lib/activity";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Building2,
  Car,
  MessageSquare,
  Search,
  ShoppingBag,
  User,
} from "lucide-react";

import { AccountScreen, type AccountRole } from "@/components/account-screen";
import { ChatsScreen } from "@/components/chats-screen";
import { GoodsScreen } from "@/components/goods-screen";
import { MarketplaceScreen } from "@/components/marketplace-screen";
import { NotificationsScreen } from "@/components/notifications-screen";
import { CookieBanner, LegalScreen } from "@/components/legal-screen";
import { ServiceSearch } from "@/components/service-search";
import { cn } from "@/lib/utils";
import type { ChatTarget } from "@/lib/chat";

type Tab = "search" | "chats" | "goods" | "cabinet" | "estate" | "auto";

const tabs: Array<{ id: Tab; label: string; icon: typeof Search }> = [
  { id: "search", label: "Поиск", icon: Search },
  { id: "chats", label: "Чаты", icon: MessageSquare },
  { id: "goods", label: "Товары", icon: ShoppingBag },
  { id: "cabinet", label: "Кабинет", icon: User },
  { id: "estate", label: "Недвижимость", icon: Building2 },
  { id: "auto", label: "Авто", icon: Car },
];

export default function App() {
  const [tab, setTab] = useState<Tab>(() => {
    if (window.location.pathname === "/cabinet" || (standalone && !location.search)) return "cabinet";
    const params = new URLSearchParams(window.location.hash.slice(1));
    return params.has("access_token") || params.get("error_code") === "otp_expired"
      ? "cabinet"
      : "search";
  });
  const [linked, setLinked] = useState<ListingRow | null>(null);
  const [linkError, setLinkError] = useState("");
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("listing");
    if (!id || !supabase) return;
    let active = true;
    supabase.from("listings").select("*").eq("id",id).maybeSingle().then(({data,error}) => {
      if (!active) return;
      if (!data) return setLinkError(error ? "Ошибка загрузки объявления" : "Объявление больше недоступно");
      setLinked(data);
      setTab(data.kind === "estate" || data.kind === "auto" ? data.kind : "goods");
    });
    return () => { active = false; };
  }, []);
  useEffect(() => { countActivity(tab); }, [tab]);
  const [role, setRole] = useState<AccountRole>("performer");
  const [navHidden, setNavHidden] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(() => location.pathname==="/notifications" || new URLSearchParams(location.search).has("notifications"));
  const [pushTarget,setPushTarget]=useState<{id:string|null;at:number}|null>(null);
  const inbox=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    if(!("serviceWorker" in navigator))return;
    const receive=(event:MessageEvent)=>{
      const data=event.data;
      if(data?.type!=="DONELY_NOTIFICATIONS")return;
      setPushTarget(prev=>prev?.at===data.at?prev:{id:data.id,at:data.at});
      setNotificationsOpen(true);
      setNavHidden(true);
      if(inbox.current)inbox.current.scrollTop=0;
      event.ports[0]?.postMessage("opened");
    };
    navigator.serviceWorker.addEventListener("message",receive);
    navigator.serviceWorker.controller?.postMessage({type:"DONELY_READY"});
    return ()=>navigator.serviceWorker.removeEventListener("message",receive);
  },[]);
  useLayoutEffect(()=>{
    const dialog=inbox.current;
    if(!notificationsOpen||!dialog)return;
    dialog.showModal();
    return ()=>dialog.close();
  },[notificationsOpen]);
  const closeInbox=()=>{
    if(location.pathname==="/notifications" || new URLSearchParams(location.search).has("notifications"))
      history.replaceState(history.state,"","/");
    setPushTarget(null);
    setNotificationsOpen(false);
    setNavHidden(false);
  };
  const [legalDoc, setLegalDoc] = useState<"terms" | "privacy" | "cookies" | null>(
    null
  );
  const [chatRequest, setChatRequest] = useState<
    (ChatTarget & { nonce: number }) | null
  >(null);

  const isAccount = tab === "cabinet";
  const isMarket = tab === "estate" || tab === "auto";

  useEffect(() => {
    let lastY = window.scrollY;

    const onScroll = (event: Event) => {
      const target = event.target;
      if (target !== document) return;
      const y = window.scrollY;

      const delta = y - lastY;
      lastY = y;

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
    if (linked || linkError || location.pathname==="/notifications" || new URLSearchParams(location.search).has("notifications")) history.replaceState(history.state, "", "/");
    setLinkError("");
    setLinked(null);
    if (next === "chats") setRole("client");
    if (next !== "chats") setChatRequest(null);
    setTab(next);
    setPushTarget(null);
    setNotificationsOpen(false);
    setNavHidden(false);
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
      {linkError && <button className="fixed top-4 left-4 z-[99] rounded-xl bg-white p-3 shadow" onClick={() => setLinkError("")}>{linkError} ×</button>}
      {tab === "search" && (
        <div className="pb-24">
          <ServiceSearch
            onOpenChat={(payload) => {
              setChatRequest({ ...payload, nonce: Date.now() });
              go("chats");
            }}
            onOpenCabinet={() => go("cabinet")}
            onOpenNotifications={() => {
              setNotificationsOpen(true);
              setNavHidden(true);
            }}
          />
        </div>
      )}

      {tab === "chats" && (
        <ChatsScreen
          covered={notificationsOpen}
          onClose={() => go("search")}
          onOpenCabinet={() => go("cabinet")}
          openTarget={chatRequest}
          onOpenTargetHandled={() => setChatRequest(null)}
        />
      )}

      {tab === "goods" && (
        <div className="pb-24">
          <GoodsScreen linked={linked}
            onOpenCabinet={() => go("cabinet")}
            onOpenNotifications={() => {
              setNotificationsOpen(true);
              setNavHidden(true);
            }}
            onOpenChat={(payload) => {
              setChatRequest({ ...payload, nonce: Date.now() });
              go("chats");
            }}
          />
        </div>
      )}

      {isAccount && (
        <AccountScreen
          role={role}
          onRoleChange={setRole}
          onSearch={() => go("search")}
          onOpenNotifications={() => {
            setNotificationsOpen(true);
            setNavHidden(true);
          }}
          onOpenLegal={(doc) => {
            setLegalDoc(doc);
            setNavHidden(true);
          }}
        />
      )}

      {isMarket && (
        <MarketplaceScreen key={tab} linked={linked}
          kind={tab === "estate" ? "estate" : "auto"}
          onClose={() => go("search")}
          onOpenCabinet={() => go("cabinet")}
          onOpenChat={(payload) => {
            setChatRequest({ ...payload, nonce: Date.now() });
            go("chats");
          }}
        />
      )}

      {legalDoc && (
        <div className="fixed inset-0 z-[80] overflow-y-auto bg-[#f2f2ef]">
          <LegalScreen doc={legalDoc} onClose={() => setLegalDoc(null)} />
        </div>
      )}

      {!legalDoc && !notificationsOpen && (
        <CookieBanner onOpenPrivacy={() => setLegalDoc("privacy")} />
      )}

      {notificationsOpen && (
        <dialog ref={inbox} aria-label="Уведомления" onCancel={e=>{e.preventDefault();closeInbox();}}
          className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain border-0 bg-[#f2f2ef] p-0 pt-[var(--edge-top)]">
          <NotificationsScreen key={pushTarget?.at} highlight={pushTarget?.id}
            onOpenChat={target => {
              setChatRequest({ ...target, nonce: Date.now() });
              go("chats");
            }}
            onClose={closeInbox}
          />
        </dialog>
      )}

      <nav
        aria-label="Навигация"
        aria-hidden={navHidden || undefined}
        className={cn(
          "app-tabs fixed bottom-[max(12px,env(safe-area-inset-bottom))] left-1/2 z-40 flex w-[min(640px,calc(100%-16px))] -translate-x-1/2 gap-0.5 rounded-[22px] border bg-white p-1 shadow-[0_12px_34px_rgba(0,0,0,0.16)] transition-[transform,opacity] duration-300 ease-out min-[420px]:w-[min(640px,calc(100%-24px))] min-[420px]:gap-1 min-[420px]:p-1.5",
          navHidden
            ? "pointer-events-none translate-y-[140%] opacity-0"
            : "translate-y-0 opacity-100"
        )}
      >
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => go(item.id)}
              aria-current={active ? "page" : undefined}
              tabIndex={navHidden ? -1 : 0}
              className={cn(
                "flex h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0 rounded-2xl px-0.5 text-[8px] font-semibold tracking-tight transition min-[720px]:h-11 min-[720px]:flex-row min-[720px]:gap-1 min-[720px]:px-1 min-[720px]:text-[10.5px]",
                active
                  ? "bg-[#1f4d36] text-white"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0 min-[720px]:h-4 min-[720px]:w-4" />
              <span className="min-w-0 max-w-full">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </main>
  );
}
