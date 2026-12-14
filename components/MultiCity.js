"use client";
import { useEffect, useState } from "react";
import { Droplets, LayoutGrid } from "lucide-react";
import WIcon from "./WIcon";
import { getWeather, kind, wmo } from "../lib/weather";
import { useT } from "../lib/i18n";

const G = { clear: ["#1565d8", "#9ed2ff"], cloud: ["#4a78b5", "#b8cfe6"], rain: ["#2b3547", "#5b6a7e"], storm: ["#141a26", "#3a4455"], snow: ["#6f8bb0", "#cfdbe8"] };
const pk = (p) => `${(+p.latitude).toFixed(1)},${(+p.longitude).toFixed(1)}`;

const bg = (k, day) => {
  const [a, b] = day ? G[k] || G.clear : ["#02050f", "#18244a"];
  const fx =
    k === "rain" || k === "storm" ? "repeating-linear-gradient(100deg, rgba(190,210,255,.2) 0 1px, transparent 1px 9px)," :
    k === "snow" ? "radial-gradient(2px 2px at 20% 30%,#fffa,transparent),radial-gradient(2px 2px at 70% 60%,#fffa,transparent),radial-gradient(1.5px 1.5px at 45% 80%,#fffa,transparent)," :
    !day ? "radial-gradient(1.5px 1.5px at 20% 25%,#fff,transparent),radial-gradient(1px 1px at 60% 15%,#fff,transparent),radial-gradient(1.5px 1.5px at 85% 40%,#fff,transparent)," :
    k === "clear" ? "radial-gradient(circle at 80% 15%, rgba(255,240,190,.75), transparent 42%)," : "";
  return `${fx}linear-gradient(160deg,${a},${b})`;
};

export default function MultiCity({ places, current, onPick, cv, tl }) {
  const { t } = useT();
  const [rows, setRows] = useState({});
  const key = places.map(pk).join("|");

  useEffect(() => {
    let off = false;
    (async () => {
      for (const p of places) {
        try { const d = await getWeather(p.latitude, p.longitude); if (off) return; setRows((r) => ({ ...r, [pk(p)]: d })); } catch {}
      }
    })();
    return () => { off = true; };
  }, [key]);

  return (
    <div>
      <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest opacity-70 mb-4"><LayoutGrid size={15} />{t("My cities")}</h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {places.map((p) => {
          const d = rows[pk(p)], c = d?.weather.current, dl = d?.weather.daily;
          if (!c) return <div key={pk(p)} className="skel h-36 !rounded-2xl" />;
          const k = kind(c.weather_code), day = c.is_day === 1, on = pk(p) === pk(current);
          return (
            <button key={pk(p)} type="button" onClick={() => onPick(p)} style={{ background: bg(k, day) }}
              className={`relative overflow-hidden rounded-2xl p-4 text-left text-white min-h-[9rem] transition hover:-translate-y-0.5 ${on ? "ring-2 ring-sky-300" : ""}`}>
              <p className="text-sm font-medium truncate">{p.name}</p>
              <p className="text-xs opacity-75 truncate">{t(wmo(c.weather_code)[1])}</p>
              <div className="flex items-end justify-between mt-5">
                <p className="text-4xl font-extralight leading-none">{Math.round(cv(c.temperature_2m))}°<span className="text-sm">{tl}</span></p>
                <WIcon code={c.weather_code} day={day} size={30} />
              </div>
              <p className="flex items-center gap-2 text-[11px] opacity-80 mt-2">
                H {Math.round(cv(dl.temperature_2m_max[7]))}° L {Math.round(cv(dl.temperature_2m_min[7]))}°
                <span className="flex items-center gap-0.5"><Droplets size={10} />{dl.precipitation_sum[7]} mm</span>
              </p>
              {d.demo && <span className="absolute top-2 right-2 text-[9px] px-1.5 py-0.5 rounded bg-black/40">demo</span>}
            </button>
          );
        })}
      </div>
      <p className="text-[11px] opacity-50 mt-3">Favorite ⭐ or search cities to fill this grid (up to 4). Tap a card to switch.</p>
    </div>
  );
}