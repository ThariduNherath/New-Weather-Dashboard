"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { wmo } from "../lib/weather";
import WIcon from "./WIcon";

export default function Compare({ cities, onRemove, cv, wv, wl, tl }) {
  const [rows, setRows] = useState([]);
  useEffect(() => {
    Promise.all(
      cities.map((p) =>
        fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.latitude}&longitude=${p.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=auto`)
          .then((r) => r.json()).then((j) => ({ name: p.name, c: j.current }))
      )
    ).then(setRows).catch(() => {});
  }, [JSON.stringify(cities)]);

  if (!cities.length) return <p className="text-sm opacity-60">Hero card eke + button eka click karala cities 3k dakwa add karanna.</p>;
  const hot = Math.max(...rows.map((r) => r.c?.temperature_2m ?? -99));
  return (
    <div className="space-y-3">
      {cities.map((p) => {
        const c = rows.find((r) => r.name === p.name)?.c;
        if (!c) return <div key={p.name} className="text-sm opacity-50">{p.name}…</div>;
        return (
          <div key={p.name} className="tile flex items-center gap-3 p-3">
            <WIcon code={c.weather_code} size={28} />
            <div className="min-w-0 flex-1">
              <p className="font-medium truncate">{p.name}{c.temperature_2m === hot && rows.length > 1 && <span className="ml-2 text-[10px] uppercase tracking-wider text-orange-400">Hottest</span>}</p>
              <p className="text-xs opacity-60">{wmo(c.weather_code)[1]} · {c.relative_humidity_2m}% · {Math.round(wv(c.wind_speed_10m))} {wl}</p>
            </div>
            <p className="text-xl font-light">{Math.round(cv(c.temperature_2m))}°{tl}</p>
            <button onClick={() => onRemove(p.name)} aria-label="Remove" className="opacity-50 hover:opacity-100"><X size={16} /></button>
          </div>
        );
      })}
    </div>
  );
}