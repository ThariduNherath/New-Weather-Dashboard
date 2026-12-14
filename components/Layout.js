"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { GripVertical, Eye, EyeOff, ChevronUp, ChevronDown } from "lucide-react";

export const IDS = ["hero", "stats", "brief", "multi", "nowcast", "activity", "h48", "chart", "aqi", "wind", "sun", "moon", "uv", "history", "heat", "surf", "tide", "air", "storm", "monsoon", "farm", "met", "windmap", "radar", "compare", "trend"];
export const NAMES = { hero: "Current", stats: "Stats", brief: "Daily briefing", multi: "My cities", nowcast: "Rain nowcast", activity: "Activities", h48: "48 hours", chart: "Temperature", aqi: "Air quality", wind: "Wind", sun: "Sun path", moon: "Moon", uv: "UV index", history: "Vs last year", heat: "Heatmap", surf: "Surf & sea", tide: "Tides", air: "Dust & air", storm: "Thunderstorm", monsoon: "Monsoon", farm: "Farm & fishing", met: "Alerts & cyclone", windmap: "Wind map", radar: "Radar & satellite", compare: "Compare", trend: "Prediction" };

const fresh = { order: IDS, hidden: [] };
const Ctx = createContext(null);
export const useLayout = () => useContext(Ctx);

export function LayoutProvider({ children }) {
  const [s, setS] = useState(fresh);
  const [edit, setEdit] = useState(false);
  const drag = useRef(null);
  useEffect(() => {
    try {
      const j = JSON.parse(localStorage.getItem("w3d-layout"));
      if (j) setS({ order: [...j.order.filter((x) => IDS.includes(x)), ...IDS.filter((x) => !j.order.includes(x))], hidden: j.hidden.filter((x) => IDS.includes(x)) });
    } catch {}
  }, []);
  const save = (n) => { setS(n); try { localStorage.setItem("w3d-layout", JSON.stringify(n)); } catch {} };
  const move = (id, to) => {
    if (!id || id === to) return;
    const f = s.order.indexOf(id), t = s.order.indexOf(to), o = s.order.filter((x) => x !== id);
    o.splice(o.indexOf(to) + (f < t ? 1 : 0), 0, id);
    save({ ...s, order: o });
  };
  const shift = (id, d) => {
    const o = [...s.order], i = o.indexOf(id), j = i + d;
    if (j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j], o[i]]; save({ ...s, order: o });
  };
  const toggle = (id) => save({ ...s, hidden: s.hidden.includes(id) ? s.hidden.filter((x) => x !== id) : [...s.hidden, id] });
  return <Ctx.Provider value={{ s, edit, setEdit, move, shift, toggle, reset: () => save(fresh), drag }}>{children}</Ctx.Provider>;
}

// id = reorderable/hideable. No id = fixed (alerts stay on top).
export function Cell({ id, i = 0, className = "", children }) {
  const L = useLayout();
  const hid = !!id && L.s.hidden.includes(id);
  if (hid && !L.edit) return null;
  const ed = !!id && L.edit;
  return (
    <div
      className={`rise min-w-0 [&>*]:h-full ${id ? "relative" : ""} ${ed ? "rounded-3xl ring-2 ring-sky-400/60" : ""} ${hid ? "opacity-50" : ""} ${className}`}
      style={{ animationDelay: `${i * 70}ms`, order: id ? L.s.order.indexOf(id) + 1 : 0 }}
      draggable={ed}
      onDragStart={(e) => { L.drag.current = id; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text", id); }}
      onDragOver={(e) => ed && e.preventDefault()}
      onDrop={(e) => { if (ed) { e.preventDefault(); L.move(L.drag.current, id); } }}
    >
      {children}
      {ed && (
        <>
          <div className="absolute inset-0 z-10 rounded-3xl cursor-grab bg-slate-950/45 !h-auto" />
          <div className="absolute z-20 inset-x-3 top-3 flex items-center gap-1.5 !h-auto">
            <span className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg bg-slate-900/85 text-white pointer-events-none"><GripVertical size={14} />{NAMES[id]}</span>
            <span className="ml-auto flex gap-1">
              {[[ChevronUp, () => L.shift(id, -1)], [ChevronDown, () => L.shift(id, 1)], [hid ? EyeOff : Eye, () => L.toggle(id)]].map(([I, f], k) => (
                <button key={k} type="button" onClick={f} className="grid place-items-center size-8 rounded-lg bg-slate-900/85 text-white hover:bg-sky-500"><I size={15} /></button>
              ))}
            </span>
          </div>
        </>
      )}
    </div>
  );
}