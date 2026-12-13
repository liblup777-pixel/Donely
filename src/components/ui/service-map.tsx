"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { customerCoords } from "@/lib/providers";
import { cn } from "@/lib/utils";

interface ServiceMapProps {
  coords: [number, number];
  themeColor: string;
  distance: number;
  online?: boolean;
  /** Where the user is. Defaults to the customer location from mock data. */
  from?: [number, number] | null;
  /** Overrides the distance pill text. */
  label?: string;
}

function ServiceMap({
  coords,
  themeColor,
  distance,
  online,
  from = customerCoords,
  label,
}: ServiceMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let map: L.Map | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;

    try {
      map = L.map(container, {
        zoomControl: false,
        scrollWheelZoom: false,
        attributionControl: true,
      });
      mapRef.current = map;

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "© OpenStreetMap",
      }).addTo(map);

      const youIcon = L.divIcon({
        className: "",
        html: '<div style="width:16px;height:16px;border-radius:50%;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 5px rgba(37,99,235,0.22),0 2px 6px rgba(0,0,0,0.25)"></div>',
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });

      const providerIcon = L.divIcon({
        className: "",
        html: `<div style="width:26px;height:26px;border-radius:50%;background:hsl(${themeColor});border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:grid;place-items:center;color:#fff;font-size:12px">★</div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      });

      L.marker(coords, { icon: providerIcon, interactive: false }).addTo(map);
      if (from) {
        L.marker(from, { icon: youIcon, interactive: false }).addTo(map);
        L.polyline([from, coords], {
          color: "#1c1917",
          weight: 2,
          opacity: 0.55,
          dashArray: "6 6",
        }).addTo(map);
        map.fitBounds(L.latLngBounds([from, coords]), {
          padding: [42, 42],
          maxZoom: 15,
        });
      } else {
        map.setView(coords, 13);
      }

      timer = setTimeout(() => map?.invalidateSize(), 60);
    } catch (error) {
      console.error("Map failed to initialise", error);
      setFailed(true);
    }

    return () => {
      if (timer) clearTimeout(timer);
      if (map) map.remove();
      mapRef.current = null;
    };
  }, [coords, themeColor, from]);

  const walk = Math.max(3, Math.round((distance * 13) / 5) * 5);
  const chip =
    label ??
    (online
      ? "Онлайн"
      : `${distance.toLocaleString("ru-RU")} км · ~${walk} мин пешком`);

  return (
    <div className="relative isolate overflow-hidden rounded-xl border">
      <div
        ref={containerRef}
        className={cn("h-[190px] w-full bg-muted", failed && "hidden")}
      />
      {failed ? (
        <div className="flex h-[190px] flex-col items-center justify-center gap-1 bg-muted px-4 text-center text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">Карта недоступна</span>
          <span>{chip}</span>
        </div>
      ) : null}
      <div className="pointer-events-none absolute left-2.5 top-2.5 z-[500] flex items-center gap-1.5 rounded-full bg-background/95 px-2.5 py-1 text-xs font-semibold shadow">
        <span className="h-2 w-2 rounded-full " style={{ backgroundColor: from ? "#2563eb" : `hsl(${themeColor})` }} />
        {chip}
      </div>
    </div>
  );
}

export { ServiceMap };
