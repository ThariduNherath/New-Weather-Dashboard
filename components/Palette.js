"use client";
import { useEffect, useRef, useState } from "react";
import { Search, MapPin, Thermometer, Wind, Languages, LayoutGrid, RotateCcw, RefreshCw, Zap, Eye, EyeOff, Command } from "lucide-react";
import { useLayout, IDS, NAMES } from "./Layout";
import { useT } from "../lib/i18n";

export default function Palette({ units, setUnits, onPick, retry, perf }) {
  const L = useLayout();
  const { lang, setLang } = useT();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const [geo, setGeo] = useState([]);
  const inp = useRef(null);
  const s = q.trim();

  useEffect(() => {
    const k = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
      else if (e.key === "Escape") setOpen(false);
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, []);
  useEffect(() => { if (open) { setQ(""); setHi(0); setTimeout(() => inp.current?.focus(), 30); } }, [open]);
  useEffect(() => setHi(0), [s]);

  useEffect(() => {
    if (s.length < 2) { setGeo([]); return; }
    const ac = new AbortController();
    const id = setTimeout(() =>
      fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(s)}&count=5`, { signal: ac.signal })
        .then((r) => r.json())
        .then((j) => setGeo((j.results || []).map((x) => ({ name: x.name, sub: [x.admin1, x.country].filter(Boolean).join(", "), latitude: x.latitude, longitude: x.longitude }))))
        .catch(() => {}), 220);
    return () => { clearTimeout(id); ac.abort(); };
  }, [s]);

  const actions = [
    { l: `Switch to °${units.t === "C" ? "F" : "C"}`, i: Thermometer, run: () => setUnits({ ...units, t: units.t === "C" ? "F" : "C" }) },
    { l: `Show wind in ${units.w === "kmh" ? "mph" : "km/h"}`, i: Wind, run: () => setUnits({ ...units, w: units.w === "kmh" ? "mph" : "kmh" }) },
    { l: lang === "en" ? "සිංහල භාෂාවට මාරු වන්න" : "Switch to English", i: Languages, run: () => setLang(lang === "en" ? "si" : "en") },
    { l: "Refresh weather", i: RefreshCw, run: retry },
    { l: "Use my location", i: MapPin, run: () => navigator.geolocation?.getCurrentPosition((p) => onPick({ name: "My location", latitude: p.coords.latitude, longitude: p.coords.longitude })) },
    { l: L.edit ? "Finish customizing" : "Customize layout", i: LayoutGrid, run: () => L.setEdit(!L.edit) },
    { l: "Reset layout", i: RotateCcw, run: L.reset },
    { l: perf.lite ? "Switch to full visuals" : "Switch to lite visuals", i: Zap, run: () => perf.setLite(!perf.lite) },
    ...IDS.map((id) => { const h = L.s.hidden.includes(id); return { l: `${h ? "Show" : "Hide"} ${NAMES[id]}`, i: h ? Eye : EyeOff, run: () => L.toggle(id) }; }),
  ].filter((x) => !s || x.l.toLowerCase().includes(s.toLowerCase()));

  const items = [...geo.map((p) => ({ l: p.name, sub: p.sub, i: MapPin, run: () => onPick(p) })), ...actions].slice(0, 12);
  const go = (x) => { if (!x) return; x.run(); setOpen(false); };
  const key = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(h + 1, items.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); go(items[hi]); }
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Command palette" className="fixed right-4 bottom-24 md:bottom-6 z-30 chip !py-2 !px-3 backdrop-blur-xl">
        <Command size={14} /><span className="hidden md:inline text-xs">K</span>
      </button>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center pt-[12vh] px-4 bg-black/60 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div className="sheet rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Command palette">
            <div className="relative border-b" style={{ borderColor: "var(--bd)" }}>
              <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 opacity-50" />
              <input ref={inp} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={key} placeholder="Search a city or type a command…" className="w-full bg-transparent outline-none py-4 pl-11 pr-4" />
            </div>
            <ul className="max-h-80 overflow-y-auto p-2">
              {items.map((x, n) => (
                <li key={x.l + n} onMouseEnter={() => setHi(n)} onClick={() => go(x)} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer ${n === hi ? "bg-sky-500/15" : ""}`}>
                  <x.i size={16} className="opacity-70 shrink-0" />
                  <span className="flex-1 min-w-0 truncate text-sm">{x.l}</span>
                  <span className="text-[11px] opacity-50 truncate max-w-[40%]">{x.sub || ""}</span>
                </li>
              ))}
              {!items.length && <li className="p-6 text-center text-sm opacity-60">No results</li>}
            </ul>
            <p className="hidden md:block px-4 py-2 text-[11px] opacity-40 border-t" style={{ borderColor: "var(--bd)" }}>↑↓ navigate · Enter run · Esc close · Ctrl/⌘ K toggle</p>
          </div>
        </div>
      )}
    </>
  );
}