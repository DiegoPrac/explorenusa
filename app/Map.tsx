"use client";
import { useEffect, useRef } from "react";
import L from "leaflet";
import type { Place } from "../lib/travel";
export default function MapView({ places, open }: { places: Place[]; open: (p: Place) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const map = L.map(ref.current!).setView([-3, 118], 4);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    }).addTo(map);
    for (const p of places) {
      const b = document.createElement("button");
      b.textContent = p.name + " →";
      b.onclick = () => open(p);
      L.circleMarker([p.lat, p.lng], {
        radius: 8,
        color: "white",
        weight: 2,
        fillColor: "#0a6054",
        fillOpacity: 1,
      })
        .addTo(map)
        .bindPopup(b);
    }
    if (places.length)
      map.fitBounds(
        places.map((p) => [p.lat, p.lng] as [number, number]),
        { padding: [24, 24], maxZoom: 11 },
      );
    return () => {
      map.remove();
    };
  }, [places, open]);
  return <div className="map" aria-label="Approximate locations" ref={ref} />;
}
