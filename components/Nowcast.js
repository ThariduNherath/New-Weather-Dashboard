"use client";
import { useEffect, useState } from "react";
import { CloudRain, CloudSun } from "lucide-react";

const col = (v) => (v < 0.1 ? "rgba(148,163,184,.35)" : v < 0.6 ? "#7dd3fc" : v < 2 ? "#38bdf8" : v < 5 ? "#6366f1" : "#a855f7");
const hm = (t) => new Date(t).toTimeString().slice(0, 5);

export default function Nowcast({ lat, lon, now, demo, hours, raining }) {
  const [bars, setBars] = useState(null);
  const [est, setEst] = useState(false);

  useEffect(() => {
    let off = false;
    const fallback = () => {
      const out = [];
      hours.slice(0, 5).forEach((h) => { const t = new Date(h.t).getTime(); for (let i = 0; i < 4; i++) out.push({ t: t + i * 9e5, v: ((h.rain || 0) / 100) * 1.2 }); });
      if (!off) { setBars(out); setEst(true); }
    };
    const go = async () => {
      if (demo) return fallback();
      try {
        const r = await fetch(`/api/nowcast?lat=${lat}&lon=${lon}`), j = await r.json();
        if (!r.ok || !j.t) throw 0;
        if (!off) { setBars(j.t.map((t, i) => ({ t: new Date(t).getTime(), v: j.v[i] || 0 }))); setEst(false); }
      } catch { fallback(); }
    };
    go();
    const id = setInterval(go, 3e5);
    return () => { off = true; clearInterval(id); };
  }, [lat, lon, demo]);

  const n = new Date(now).getTime();
  const list = (bars || []).filter((b) => b.t + 9e5 > n).slice(0, 12);
  const wet = (b) => b.v >= 0.1;
  const mins = (t) => Math.max(5, Math.round((t - n) / 3e5) * 5);
  let msg = "Checking rain…", Icon = CloudSun;
  if (list.length) {
    if (wet(list[0])) {
      const j = list.findIndex((b) => !wet(b));
      msg = j < 0 ? "Raining now, continues 3+ hours" : `Raining now, stops in ~${mins(list[j].t)} min`; Icon = CloudRain;
    } else {
      const j = list.findIndex(wet);
      msg = j < 0 ? "No rain in the next 3 hours" : `Rain starts in ~${mins(list[j].t)} min`; Icon = j < 0 ? CloudSun : CloudRain;
    }
  }
  if (raining && list.length && !wet(list[0])) { msg = "Raining now. Check the radar for when it stops."; Icon = CloudRain; }
  const peak = Math.max(0, ...list.map((b) => b.v)), mmh = peak * 4;
  const scale = Math.max(0.6, peak);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest opacity-70"><CloudRain size={15} />Rain nowcast</h2>
        {est && <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300">Hourly estimate</span>}
      </div>
      <div className="flex items-center gap-3 mb-4">
        <span className="grid place-items-center size-11 rounded-2xl bg-sky-500/15 text-sky-300 shrink-0"><Icon size={22} /></span>
        <div className="min-w-0">
          <p className="font-medium leading-tight">{msg}</p>
          <p className="text-xs opacity-60">{mmh >= 0.4 ? `Peak ~${mmh.toFixed(1)} mm/h · ${mmh < 2.5 ? "light" : mmh < 7.6 ? "moderate" : "heavy"}` : "Dry or trace amounts"}</p>
        </div>
      </div>
      {list.length === 0 ? <div className="skel h-28" /> : (
        <>
          <div className="flex items-end gap-1 h-40">
            {list.map((b, i) => (
              <div key={b.t} title={`${hm(b.t)} · ${(b.v * 4).toFixed(1)} mm/h`} className="flex-1 rounded-t-md transition-all duration-700"
                style={{ height: `${Math.max(6, (b.v / scale) * 100)}%`, background: col(b.v), outline: i === 0 ? "1px solid rgba(255,255,255,.5)" : "none" }} />
            ))}
          </div>
          <div className="flex gap-1 mt-1.5">
            {list.map((b, i) => <span key={b.t} className="flex-1 text-[10px] opacity-55 whitespace-nowrap">{i === 0 ? "Now" : i % 4 === 0 ? hm(b.t) : ""}</span>)}
          </div>
        </>
      )}
    </div>
  );
}