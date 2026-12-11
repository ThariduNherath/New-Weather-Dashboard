"use client";
import { useEffect, useRef, useState } from "react";
import { Search, MapPin, X, Loader2, CloudRain, Star, History, Menu, Home, ArrowLeft, Trash2 } from "lucide-react";

const cache = new Map();
const pk = (p) => `${(+p.latitude).toFixed(1)},${(+p.longitude).toFixed(1)}`;

const Seg = ({ opts, val, on, full }) => (
  <div className={`flex p-0.5 rounded-xl tile ${full ? "w-full" : ""}`}>
    {opts.map(([v, l]) => (
      <button key={v} type="button" onClick={() => on(v)} className={`${full ? "flex-1 py-2.5 text-sm" : "px-2.5 py-1.5 text-xs"} rounded-[.65rem] font-medium transition ${val === v ? "bg-sky-500 text-white shadow" : "opacity-70 hover:opacity-100"}`}>{l}</button>
    ))}
  </div>
);

function useSearch(q) {
  const [res, setRes] = useState([]);
  const [busy, setBusy] = useState(false);
  const s = q.trim(), live = s.length >= 2;
  useEffect(() => {
    if (!live) { setRes([]); setBusy(false); return; }
    if (cache.has(s)) { setRes(cache.get(s)); setBusy(false); return; }
    setBusy(true);
    const ac = new AbortController();
    const t = setTimeout(() => {
      fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(s)}&count=8&language=en`, { signal: ac.signal })
        .then((r) => r.json())
        .then((j) => {
          const r = (j.results || []).map((x) => ({ name: x.name, sub: [x.admin1, x.country].filter(Boolean).join(", "), cc: x.country_code, latitude: x.latitude, longitude: x.longitude }));
          cache.set(s, r); setRes(r); setBusy(false);
        })
        .catch((e) => e.name !== "AbortError" && setBusy(false));
    }, 220);
    return () => { clearTimeout(t); ac.abort(); };
  }, [s]);
  return { res, busy, s, live };
}

function ResultList({ items, live, busy, s, hi, setHi, pick }) {
  return (
    <>
      {!live && items.length > 0 && <p className="px-4 pt-3 pb-1 text-[11px] uppercase tracking-widest opacity-50">Recent</p>}
      {live && !busy && !items.length && <p className="px-4 py-4 text-sm opacity-60">No match for “{s}”</p>}
      <ul>
        {items.map((r, i) => (
          <li key={pk(r) + r.name} onMouseEnter={() => setHi?.(i)} onClick={() => pick(r)}
            className={`flex items-center gap-3 px-4 py-3 cursor-pointer ${i === hi ? "bg-sky-500/15" : "active:bg-sky-500/15"}`}>
            <span className="grid place-items-center size-9 rounded-lg tile text-[10px] font-semibold shrink-0">{live ? r.cc || "··" : <History size={14} />}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium truncate">{r.name}</span>
              {r.sub && <span className="block text-xs opacity-55 truncate">{r.sub}</span>}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function Navbar({ units, setUnits, recent, fav = [], place, onPick, onRemove, onClear }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);       // desktop dropdown
  const [mSearch, setMSearch] = useState(false); // mobile search overlay
  const [menu, setMenu] = useState(false);       // mobile menu sheet
  const [hi, setHi] = useState(0);
  const [geo, setGeo] = useState(false);
  const box = useRef(null), inp = useRef(null), minp = useRef(null);
  const { res, busy, s, live } = useSearch(q);
  const items = live ? res : recent;

  useEffect(() => setHi(0), [s]);
  useEffect(() => {
    const down = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const key = (e) => { if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); inp.current?.focus(); } };
    document.addEventListener("mousedown", down); addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); removeEventListener("keydown", key); };
  }, []);
  useEffect(() => {
    document.body.style.overflow = mSearch || menu ? "hidden" : "";
    if (mSearch) setTimeout(() => minp.current?.focus(), 50);
    return () => { document.body.style.overflow = ""; };
  }, [mSearch, menu]);

  const pick = (p) => { if (!p) return; onPick(p); setQ(""); setOpen(false); setMSearch(false); setMenu(false); inp.current?.blur(); };
  const onKey = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(h + 1, items.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); pick(items[hi]); }
    else if (e.key === "Escape") { setOpen(false); setMSearch(false); inp.current?.blur(); }
  };

  const locate = () => {
    if (!navigator.geolocation) return;
    setGeo(true); setMenu(false);
    navigator.geolocation.getCurrentPosition(
      async ({ coords: { latitude, longitude } }) => {
        let name = "My location", sub = "";
        try {
          const j = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`).then((r) => r.json());
          name = j.city || j.locality || name;
          sub = [j.principalSubdivision, j.countryName].filter(Boolean).join(", ");
        } catch {}
        onPick({ name, sub, latitude, longitude }); setGeo(false);
      },
      () => { setGeo(false); alert("Location permission denied"); },
      { timeout: 10000 }
    );
  };

  const T = [["C", "°C"], ["F", "°F"]], W = [["kmh", "km/h"], ["mph", "mph"]];
  const ib = "card ibtn !size-10";
  const favKeys = fav.map(pk);
  const rec = recent.filter((p) => !favKeys.includes(pk(p)));

  return (
    <>
      {/* ===== DESKTOP / TABLET ===== */}
      <header className="sticky top-0 z-40 hidden md:block">
        <div className="max-w-7xl mx-auto px-8 pt-3">
          <div className="nav-pill flex items-center gap-3 p-2 pl-3">
            <div className="flex items-center gap-2.5">
              <span className="grid place-items-center size-9 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 text-white shadow-lg shadow-sky-500/30"><CloudRain size={19} /></span>
              <span className="font-semibold tracking-tight">Weather<span className="opacity-50 font-normal">Pro</span></span>
            </div>

            <div ref={box} className="relative flex-1 max-w-xl mx-auto">
              <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none" />
              <input ref={inp} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={onKey}
                placeholder="Search any city…" autoComplete="off" spellCheck={false} className="field !py-2.5 pr-14" />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                {busy ? <Loader2 size={16} className="animate-spin opacity-60" /> : q ? <button type="button" onClick={() => { setQ(""); inp.current?.focus(); }} aria-label="Clear"><X size={16} className="opacity-60" /></button> : <kbd className="text-[10px] opacity-50 border rounded px-1.5 py-0.5" style={{ borderColor: "var(--bd)" }}>/</kbd>}
              </div>
              {open && (items.length > 0 || (live && !busy)) && (
                <div className="absolute z-50 left-0 right-0 mt-2 rounded-2xl overflow-hidden border shadow-2xl max-h-96 overflow-y-auto" style={{ background: "var(--pop)", borderColor: "var(--bd)" }}>
                  <ResultList items={items} live={live} busy={busy} s={s} hi={hi} setHi={setHi} pick={pick} />
                  <p className="px-4 py-2 text-[11px] opacity-40 border-t" style={{ borderColor: "var(--bd)" }}>↑↓ navigate · Enter select · Esc close</p>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button type="button" onClick={locate} title="My location" aria-label="My location" className={ib}>{geo ? <Loader2 size={17} className="animate-spin" /> : <MapPin size={17} />}</button>
              <Seg opts={T} val={units.t} on={(v) => setUnits({ ...units, t: v })} />
              <Seg opts={W} val={units.w} on={(v) => setUnits({ ...units, w: v })} />
            </div>
          </div>
        </div>
      </header>

      {/* ===== MOBILE TOP BAR ===== */}
      <header className="md:hidden sticky top-0 z-40 safe-t px-4 pb-2" style={{ background: "linear-gradient(180deg, rgba(5,9,20,.7), transparent)" }}>
        <div className="flex items-center gap-2">
          <span className="grid place-items-center size-9 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 text-white shadow-lg shadow-sky-500/30"><CloudRain size={19} /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold leading-tight truncate">{place?.name}</p>
            <p className="text-[11px] opacity-55 leading-tight truncate">{place?.sub || "Weather Pro"}</p>
          </div>
          <button type="button" onClick={() => setMSearch(true)} aria-label="Search" className={ib}><Search size={17} /></button>
          <button type="button" onClick={() => setMenu(true)} aria-label="Menu" className={ib}><Menu size={18} /></button>
        </div>
      </header>

      {/* ===== MOBILE BOTTOM TAB BAR ===== */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 px-3 safe-b">
        <div className="nav-pill flex items-center justify-around p-1.5">
          <button type="button" className={`tab ${!mSearch && !menu ? "on" : ""}`} onClick={() => { setMSearch(false); setMenu(false); scrollTo({ top: 0, behavior: "smooth" }); }}><Home size={20} />Home</button>
          <button type="button" className={`tab ${mSearch ? "on" : ""}`} onClick={() => { setMenu(false); setMSearch(true); }}><Search size={20} />Search</button>
          <button type="button" className="tab" onClick={locate}>{geo ? <Loader2 size={20} className="animate-spin" /> : <MapPin size={20} />}Locate</button>
          <button type="button" className={`tab ${menu ? "on" : ""}`} onClick={() => { setMSearch(false); setMenu(true); }}><Menu size={20} />Menu</button>
        </div>
      </nav>

      {/* ===== MOBILE SEARCH OVERLAY ===== */}
      {mSearch && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col up" style={{ background: "var(--pop)" }}>
          <div className="flex items-center gap-2 p-3 safe-t border-b" style={{ borderColor: "var(--bd)" }}>
            <button type="button" onClick={() => setMSearch(false)} aria-label="Back" className={ib}><ArrowLeft size={18} /></button>
            <div className="relative flex-1">
              <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none" />
              <input ref={minp} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="Search any city…" autoComplete="off" spellCheck={false} className="field !py-3 pr-10" />
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {busy ? <Loader2 size={16} className="animate-spin opacity-60" /> : q && <button type="button" onClick={() => { setQ(""); minp.current?.focus(); }} aria-label="Clear"><X size={16} className="opacity-60" /></button>}
              </div>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            <ResultList items={items} live={live} busy={busy} s={s} hi={-1} pick={pick} />
            {!live && !items.length && <p className="p-8 text-center text-sm opacity-50">Type a city name to search</p>}
          </div>
        </div>
      )}

      {/* ===== MOBILE MENU SHEET ===== */}
      {menu && (
        <div className="md:hidden fixed inset-0 z-50" onClick={() => setMenu(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div onClick={(e) => e.stopPropagation()} className="sheet up absolute bottom-0 inset-x-0 rounded-t-3xl p-5 safe-b max-h-[85vh] overflow-y-auto">
            <div className="mx-auto w-10 h-1 rounded-full bg-white/25 mb-4" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-lg">Menu</h3>
              <button type="button" onClick={() => setMenu(false)} aria-label="Close" className="ibtn card !size-9"><X size={17} /></button>
            </div>

            <p className="text-[11px] uppercase tracking-widest opacity-50 mb-2">Units</p>
            <div className="space-y-2 mb-5">
              <Seg full opts={T} val={units.t} on={(v) => setUnits({ ...units, t: v })} />
              <Seg full opts={W} val={units.w} on={(v) => setUnits({ ...units, w: v })} />
            </div>

            <button type="button" onClick={locate} className="w-full card flex items-center gap-3 !p-3 mb-5"><MapPin size={18} className="text-sky-400" /><span className="text-sm font-medium">Use my current location</span></button>

            {fav.length > 0 && (
              <>
                <p className="text-[11px] uppercase tracking-widest opacity-50 mb-2">Favorites</p>
                <div className="space-y-1 mb-5">
                  {fav.map((p) => (
                    <div key={pk(p)} onClick={() => pick(p)} className="flex items-center gap-3 p-3 rounded-xl tile active:bg-sky-500/15">
                      <Star size={16} fill="#facc15" color="#facc15" /><span className="text-sm flex-1 truncate">{p.name}</span>
                      {pk(p) === pk(place) && <span className="text-[10px] text-sky-400">Current</span>}
                    </div>
                  ))}
                </div>
              </>
            )}

            {rec.length > 0 && (
              <>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[11px] uppercase tracking-widest opacity-50">Recent</p>
                  <button type="button" onClick={onClear} className="flex items-center gap-1 text-xs opacity-60"><Trash2 size={12} />Clear</button>
                </div>
                <div className="space-y-1">
                  {rec.map((p) => (
                    <div key={pk(p)} onClick={() => pick(p)} className="flex items-center gap-3 p-3 rounded-xl tile active:bg-sky-500/15">
                      <History size={16} className="opacity-60" />
                      <span className="min-w-0 flex-1"><span className="block text-sm truncate">{p.name}</span>{p.sub && <span className="block text-xs opacity-50 truncate">{p.sub}</span>}</span>
                      <button type="button" aria-label="Remove" onClick={(e) => { e.stopPropagation(); onRemove(p); }} className="p-1 opacity-50"><X size={15} /></button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

// Desktop-only chips row (mobile uses the menu sheet)
export function Places({ place, fav, recent, onPick, onRemove, onClear }) {
  const favKeys = fav.map(pk);
  const rec = recent.filter((p) => !favKeys.includes(pk(p)));
  if (!fav.length && !rec.length) return null;
  const on = (p) => pk(p) === pk(place);
  return (
    <div className="hidden md:flex items-center gap-2 overflow-x-auto noscroll mb-6 py-1">
      {fav.map((p) => <div key={"f" + pk(p)} onClick={() => onPick(p)} className={`chip !pr-3 ${on(p) ? "on" : ""}`}><Star size={13} fill="#facc15" color="#facc15" />{p.name}</div>)}
      {rec.map((p) => (
        <div key={"r" + pk(p)} onClick={() => onPick(p)} className={`chip ${on(p) ? "on" : ""}`}>
          <History size={13} className="opacity-60" />{p.name}
          <button type="button" aria-label="Remove" onClick={(e) => { e.stopPropagation(); onRemove(p); }} className="grid place-items-center size-5 rounded-full opacity-50 hover:opacity-100 hover:bg-white/15"><X size={12} /></button>
        </div>
      ))}
      {rec.length > 0 && <button type="button" onClick={onClear} className="text-xs opacity-50 hover:opacity-100 whitespace-nowrap px-2">Clear all</button>}
    </div>
  );
}