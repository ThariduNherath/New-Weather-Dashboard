"use client";
import { useState } from "react";
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, Cell as BC, ComposedChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine } from "recharts";
import { Waves, Wind, Zap, CloudRain, Sprout, ArrowUp, ArrowDown, Fish } from "lucide-react";
import { useExtra } from "../lib/extra";
import { useT } from "../lib/i18n";
import { aqiLabel } from "../lib/weather";
import { BEACHES, near } from "./DataCards";

const tip = { background: "rgba(10,18,38,.95)", color: "#fff", border: 0, borderRadius: 12 };
const tick = { fill: "currentColor", fontSize: 11, opacity: 0.7 };
const hhmm = (ts) => new Date(ts).toTimeString().slice(0, 5);

const Title = ({ icon: I, children, right }) => {
  const { t } = useT();
  return (
    <div className="flex items-center justify-between gap-3 mb-4">
      <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest opacity-70"><I size={15} />{typeof children === "string" ? t(children) : children}</h2>
      {right}
    </div>
  );
};
const Wait = ({ s, h = "h-40" }) => s.err ? (
  <div className="text-sm opacity-70"><p className="mb-2">Data unavailable right now.</p><button type="button" onClick={s.retry} className="chip !py-1.5">Retry</button></div>
) : <div className={`skel ${h}`} />;
const Tile = ({ k, v, c, sub }) => (
  <div className="tile p-3"><p className="text-[11px] uppercase tracking-wider opacity-55">{k}</p><p className="text-lg font-light mt-1" style={c ? { color: c } : undefined}>{v}</p>{sub && <p className="text-[11px] opacity-55">{sub}</p>}</div>
);

/* ---------- Tides ---------- */
export function TideCard({ lat, lon, now }) {
  const [ni, nd] = near(lat, lon);
  const b = nd < 150 ? BEACHES[ni] : null;
  const s = useExtra("tide", b ? b[1] : lat, b ? b[2] : lon);
  let body = <Wait s={s} h="h-56" />;
  if (s.data) {
    const { t, h } = s.data;
    if (!h || h.every((v) => v == null)) body = <p className="text-sm opacity-60">No tide data for this point. Choose a coastal city.</p>;
    else {
      const T = t.map((x) => new Date(x).getTime()), n = new Date(now).getTime(), ev = [];
      for (let i = 1; i < h.length - 1; i++) {
        if (h[i] == null || h[i - 1] == null || h[i + 1] == null) continue;
        const hi = h[i] > h[i - 1] && h[i] >= h[i + 1], lo = h[i] < h[i - 1] && h[i] <= h[i + 1];
        if (!hi && !lo) continue;
        const dn = h[i - 1] - 2 * h[i] + h[i + 1], off = dn ? (0.5 * (h[i - 1] - h[i + 1])) / dn : 0;
        ev.push({ hi, ts: T[i] + off * 36e5, v: h[i] });
      }
      const next = ev.filter((e) => e.ts > n).slice(0, 4);
      const i0 = Math.max(0, T.findIndex((x) => x >= n - 36e5));
      const rows = t.slice(i0, i0 + 48).map((x, k) => ({ lab: `${x.slice(5, 10)} ${x.slice(11, 16)}`, v: h[i0 + k] }));
      const rising = (h[i0 + 1] ?? 0) > (h[i0] ?? 0);
      body = (
        <>
          <p className="text-3xl font-light flex items-center gap-2">{rising ? <ArrowUp className="text-sky-400" /> : <ArrowDown className="text-amber-400" />}{rising ? "Rising" : "Falling"}<span className="text-base opacity-60">{(h[i0] ?? 0).toFixed(2)} m</span></p>
          <div className="grid grid-cols-2 gap-2 my-3">
            {next.map((e) => (
              <div key={e.ts} className="tile p-2.5 flex items-center gap-2 text-sm">
                {e.hi ? <ArrowUp size={15} className="text-sky-400" /> : <ArrowDown size={15} className="text-amber-400" />}
                <span className="flex-1">{e.hi ? "High" : "Low"} {hhmm(e.ts)}</span><span className="opacity-60 tabular-nums">{e.v.toFixed(2)} m</span>
              </div>
            ))}
          </div>
          <div className="h-36 min-w-0">
            <ResponsiveContainer>
              <AreaChart data={rows}>
                <defs><linearGradient id="td" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#38bdf8" stopOpacity={0.55} /><stop offset="100%" stopColor="#38bdf8" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke="currentColor" strokeOpacity={0.1} vertical={false} />
                <XAxis dataKey="lab" tick={tick} stroke="none" interval={7} tickFormatter={(v) => v.slice(6)} />
                <YAxis tick={tick} stroke="none" width={32} domain={["auto", "auto"]} />
                <Tooltip contentStyle={tip} formatter={(v) => [`${v.toFixed(2)} m`, "Sea level"]} />
                <ReferenceLine x={rows[0].lab} stroke="#fff" strokeOpacity={0.5} label={{ value: "Now", fill: "#fff", fontSize: 10 }} />
                <Area type="monotone" dataKey="v" stroke="#38bdf8" strokeWidth={2.5} fill="url(#td)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] opacity-50 mt-2">Model estimate (±1 h). Sri Lankan tides are small, about 0.3–0.7 m. Not for navigation.</p>
        </>
      );
    }
  }
  return <div ref={s.ref}><Title icon={Waves}>Tide & sea level</Title>{b && <p className="text-xs opacity-60 -mt-2 mb-3">Nearest coast: {b[0]}</p>}{body}</div>;
}

/* ---------- Air / dust forecast ---------- */
export function AirCard({ lat, lon, now }) {
  const s = useExtra("air", lat, lon);
  let body = <Wait s={s} h="h-56" />;
  if (s.data) {
    const D = s.data, i0 = Math.max(0, D.t.findIndex((x) => x.startsWith(now.slice(0, 13))));
    const rows = D.t.slice(i0, i0 + 24).map((x, k) => ({ h: x.slice(11, 16), aqi: D.aqi[i0 + k], pm10: D.pm10[i0 + k] }));
    const cur = rows[0];
    if (cur?.aqi == null) body = <p className="text-sm opacity-60">No air quality data for this location.</p>;
    else {
      const [lbl, col] = aqiLabel(cur.aqi), best = rows.reduce((a, r) => ((r.aqi ?? 999) < (a.aqi ?? 999) ? r : a), rows[0]);
      const dust = D.dust[i0] ?? 0;
      body = (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <Tile k="AQI now" v={cur.aqi} c={col} sub={lbl} />
            <Tile k="PM2.5" v={`${(D.pm25[i0] ?? 0).toFixed(0)} µg/m³`} />
            <Tile k="PM10" v={`${(cur.pm10 ?? 0).toFixed(0)} µg/m³`} />
            <Tile k="Dust" v={`${dust.toFixed(0)} µg/m³`} sub={dust >= 100 ? "Dust event" : "Normal"} />
          </div>
          <div className="h-44 min-w-0">
            <ResponsiveContainer>
              <ComposedChart data={rows}>
                <defs><linearGradient id="aq" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#f59e0b" stopOpacity={0.5} /><stop offset="100%" stopColor="#f59e0b" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke="currentColor" strokeOpacity={0.1} vertical={false} />
                <XAxis dataKey="h" tick={tick} stroke="none" interval={3} />
                <YAxis tick={tick} stroke="none" width={30} />
                <Tooltip contentStyle={tip} />
                <Area type="monotone" dataKey="aqi" name="AQI" stroke="#f59e0b" strokeWidth={2.5} fill="url(#aq)" />
                <Line type="monotone" dataKey="pm10" name="PM10" stroke="#a78bfa" strokeWidth={2} strokeDasharray="5 5" dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs opacity-60 mt-3">Cleanest air around <b>{best.h}</b> (AQI {best.aqi}). {cur.aqi > 100 ? "Sensitive groups should limit time outdoors. " : ""}Pollen forecasts exist only for Europe, so this shows particles and dust.</p>
        </>
      );
    }
  }
  return <div ref={s.ref}><Title icon={Wind}>Dust & air forecast</Title>{body}</div>;
}

/* ---------- Thunderstorm / lightning (CAPE) ---------- */
const CL = [[300, "Low", "#22c55e"], [1000, "Moderate", "#eab308"], [2500, "High", "#f97316"], [1e9, "Extreme", "#ef4444"]];
const cl = (v) => CL.find(([m]) => v < m);

export function StormCard({ lat, lon, now }) {
  const s = useExtra("storm", lat, lon);
  let body = <Wait s={s} h="h-48" />;
  if (s.data) {
    const D = s.data, i0 = Math.max(0, D.t.findIndex((x) => x.startsWith(now.slice(0, 13))));
    const rows = D.t.slice(i0, i0 + 24).map((x, k) => ({ h: x.slice(11, 16), cape: D.cape[i0 + k] ?? 0 }));
    const cur = rows[0].cape, pk = rows.reduce((a, r) => (r.cape > a.cape ? r : a), rows[0]);
    const [, ln, lc] = cl(cur), [, pn, pc] = cl(pk.cape);
    body = (
      <>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <Tile k="Lightning risk now" v={ln} c={lc} sub={`CAPE ${Math.round(cur)} J/kg`} />
          <Tile k="Peak next 24 h" v={pn} c={pc} sub={`${Math.round(pk.cape)} J/kg at ${pk.h}`} />
        </div>
        <div className="h-36 min-w-0">
          <ResponsiveContainer>
            <BarChart data={rows}>
              <CartesianGrid stroke="currentColor" strokeOpacity={0.1} vertical={false} />
              <XAxis dataKey="h" tick={tick} stroke="none" interval={3} />
              <YAxis tick={tick} stroke="none" width={34} />
              <Tooltip contentStyle={tip} cursor={{ fill: "rgba(255,255,255,.06)" }} formatter={(v) => [`${Math.round(v)} J/kg`, "CAPE"]} />
              <Bar dataKey="cape" radius={[5, 5, 0, 0]}>{rows.map((r) => <BC key={r.h} fill={cl(r.cape)[2]} />)}</Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="text-xs opacity-60 mt-3">CAPE measures how much energy the air has to build storms. Above ~1000 J/kg, thunderstorms are likely when a trigger (heat, sea breeze, monsoon front) arrives. If thunder follows lightning within 30 s, go indoors and wait 30 min after the last rumble.</p>
      </>
    );
  }
  return <div ref={s.ref}><Title icon={Zap}>Thunderstorm risk</Title>{body}</div>;
}

/* ---------- Monsoon tracker (Sri Lanka) ---------- */
const SEA = { NE: ["North-East Monsoon", "#38bdf8", "Dec–Feb. Rain mainly in the north, east and dry zone. West and south are drier and sunnier."],
  IM1: ["First Inter-monsoon", "#f59e0b", "Mar–Apr. Hot and humid with afternoon thunderstorms, mostly in the south-west and hill country."],
  SW: ["South-West Monsoon", "#6366f1", "May–Sep. Heavy rain, strong winds and rough seas on the west, south and hills. North and east stay dry."],
  IM2: ["Second Inter-monsoon", "#a855f7", "Oct–Nov. The wettest, stormiest spell, with thunderstorms and cyclone risk in the Bay of Bengal."] };
const MS = ["NE", "NE", "IM1", "IM1", "SW", "SW", "SW", "SW", "SW", "IM2", "IM2", "NE"];

export function MonsoonCard({ lat, lon, now }) {
  const s = useExtra("rain", lat, lon);
  const m = new Date(now).getMonth(), [name, col, desc] = SEA[MS[m]];
  const win = (w, lbl) => {
    const pct = w.avg > 0 ? Math.round((w.cur / w.avg) * 100) : null;
    const st = pct == null ? "" : pct >= 120 ? "Wetter than usual" : pct >= 80 ? "Near normal" : "Drier than usual";
    return (
      <div className="tile p-3">
        <p className="text-[11px] uppercase tracking-wider opacity-55">{lbl}</p>
        <p className="text-lg font-light mt-1">{w.cur} mm <span className="text-xs opacity-60">vs {w.avg} mm avg</span></p>
        {pct != null && <><div className="h-1.5 rounded-full bg-white/10 mt-2 overflow-hidden"><div className="h-full rounded-full" style={{ width: Math.min(100, pct / 2) + "%", background: pct >= 120 ? "#38bdf8" : pct >= 80 ? "#22c55e" : "#f59e0b" }} /></div><p className="text-[11px] opacity-70 mt-1">{pct}% · {st}</p></>}
      </div>
    );
  };
  return (
    <div ref={s.ref}>
      <Title icon={CloudRain}>Monsoon tracker</Title>
      <p className="text-xl font-light" style={{ color: col }}>{name}</p>
      <p className="text-xs opacity-65 mb-3">{desc}</p>
      <div className="flex gap-1 mb-1">{MS.map((k, i) => <div key={i} className="flex-1 h-2.5 rounded-sm" style={{ background: SEA[k][1], opacity: i === m ? 1 : 0.35, outline: i === m ? "2px solid #fff" : "none" }} />)}</div>
      <div className="flex gap-1 mb-4">{"JFMAMJJASOND".split("").map((x, i) => <span key={i} className="flex-1 text-center text-[10px] opacity-55">{x}</span>)}</div>
      {s.data ? <div className="grid sm:grid-cols-2 gap-3">{win(s.data.d30, "Last 30 days")}{win(s.data.d90, "Last 90 days")}</div> : <Wait s={s} h="h-20" />}
      <p className="text-[11px] opacity-50 mt-3">Seasons follow Sri Lanka's monsoon calendar. "Avg" is the same period in the previous 2 years, so it's a short baseline, not a 30-year climate normal.</p>
    </div>
  );
}

/* ---------- Farming + fishing ---------- */
export function FarmCard({ lat, lon, c, hours }) {
  const s = useExtra("farm", lat, lon);
  const g = c.wind_gusts_10m, storm = hours.slice(0, 24).some((x) => x.code >= 95);
  const sea = storm || g >= 40 ? ["Unsafe. Stay ashore.", "#ef4444"] : g >= 25 || c.wind_speed_10m >= 20 ? ["Caution. Small boats stay near shore.", "#f59e0b"] : ["Good conditions for fishing and boating.", "#22c55e"];
  let body = <Wait s={s} h="h-56" />;
  if (s.data) {
    const D = s.data, sum = (a, i, j) => a.slice(i, j).reduce((x, v) => x + (v || 0), 0);
    const past = sum(D.rain, 0, 7), fut = sum(D.rain, 7, 14), et = sum(D.et0, 7, 14), bal = fut - et, sm = D.sm[7];
    const rows = D.t.map((x, i) => ({ day: x.slice(5), rain: D.rain[i] ?? 0, et0: D.et0[i] ?? 0 }));
    const smL = sm == null ? ["n/a", "#999"] : sm < 15 ? ["Dry", "#ef4444"] : sm < 30 ? ["Good", "#22c55e"] : sm < 40 ? ["Moist", "#38bdf8"] : ["Saturated", "#6366f1"];
    const adv = [];
    if (sm != null && sm < 20 && bal < -10) adv.push("Soil is drying and little rain is due. Plan irrigation.");
    if (sm != null && sm >= 40) adv.push("Soil is saturated. Avoid heavy field work and check drainage.");
    if (fut > 60) adv.push("Heavy rain ahead. Delay spraying and fertiliser; protect harvested crops.");
    if (sum(D.rain, 7, 10) < 5) adv.push("Dry next 3 days. A good window for harvesting and drying paddy.");
    if (!adv.length) adv.push("No special action needed this week.");
    body = (
      <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
        <div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <Tile k="Soil moisture" v={sm == null ? "–" : `${sm}%`} c={smL[1]} sub={smL[0]} />
            <Tile k="Rain last 7 d" v={`${past.toFixed(0)} mm`} />
            <Tile k="Rain next 7 d" v={`${fut.toFixed(0)} mm`} />
            <Tile k="Water balance" v={`${bal > 0 ? "+" : ""}${bal.toFixed(0)} mm`} c={bal < -10 ? "#f59e0b" : "#22c55e"} sub={`ET₀ ${et.toFixed(0)} mm`} />
          </div>
          <div className="h-44 min-w-0">
            <ResponsiveContainer>
              <ComposedChart data={rows}>
                <CartesianGrid stroke="currentColor" strokeOpacity={0.1} vertical={false} />
                <XAxis dataKey="day" tick={tick} stroke="none" interval={1} />
                <YAxis tick={tick} stroke="none" width={28} />
                <Tooltip contentStyle={tip} />
                <ReferenceLine x={rows[7].day} stroke="#fff" strokeOpacity={0.5} label={{ value: "Today", fill: "#fff", fontSize: 10 }} />
                <Bar dataKey="rain" name="Rain (mm)" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                <Line type="monotone" dataKey="et0" name="Evapotranspiration (mm)" stroke="#f59e0b" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="space-y-3">
          <div className="tile p-3"><p className="flex items-center gap-2 text-xs uppercase tracking-wider opacity-60 mb-2"><Sprout size={14} />Farming</p><ul className="space-y-1.5 text-sm list-disc pl-4">{adv.map((x) => <li key={x}>{x}</li>)}</ul></div>
          <div className="tile p-3"><p className="flex items-center gap-2 text-xs uppercase tracking-wider opacity-60 mb-2"><Fish size={14} />Fishing</p><p className="text-sm" style={{ color: sea[1] }}>{sea[0]}</p><p className="text-[11px] opacity-55 mt-1">Gusts {Math.round(g)} km/h{storm ? " · thunderstorm expected" : ""}. Check Dept. of Fisheries / Met Dept. notices before going to sea.</p></div>
        </div>
      </div>
    );
  }
  return <div ref={s.ref}><Title icon={Sprout}>Farm & fishing</Title>{body}</div>;
}