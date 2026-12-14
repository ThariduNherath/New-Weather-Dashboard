"use client";
import { Fragment, useEffect, useState } from "react";
import { ResponsiveContainer, ComposedChart, LineChart, BarChart, Bar, Cell as BC, Area, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { History as HistIcon, Sun, Waves, LayoutGrid, TrendingUp, ShieldAlert, ExternalLink } from "lucide-react";
import { useExtra, holt, movAvg } from "../lib/extra";
import { useT } from "../lib/i18n";

const tip = { background: "rgba(10,18,38,.95)", color: "#fff", border: 0, borderRadius: 12 };
const tick = { fill: "currentColor", fontSize: 11, opacity: 0.7 };
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const r1 = (v) => +v.toFixed(1);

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
  <div className="text-sm opacity-70">
    <p className="mb-2">Data unavailable right now.</p>
    <button type="button" onClick={s.retry} className="chip !py-1.5">Retry</button>
  </div>
) : <div className={`skel ${h}`} />;
const Tile = ({ k, v, c }) => (
  <div className="tile p-3"><p className="text-[11px] uppercase tracking-wider opacity-55">{k}</p><p className="text-lg font-light mt-1" style={c ? { color: c } : undefined}>{v}</p></div>
);
const Seg = ({ opts, val, on }) => (
  <div className="flex p-0.5 rounded-xl tile">
    {opts.map(([v, l]) => (
      <button key={v} type="button" onClick={() => on(v)} className={`px-2.5 py-1 rounded-[.65rem] text-xs font-medium transition ${val === v ? "bg-sky-500 text-white" : "opacity-70 hover:opacity-100"}`}>{l}</button>
    ))}
  </div>
);

/* ---------- 1. Historical comparison ---------- */
export function YearCompare({ lat, lon, d, cv, tl }) {
  const s = useExtra("hist", lat, lon);
  let body = <Wait s={s} />;
  if (s.data) {
    const m = s.data.mean || [];
    if (m.length < 7 || m.some((v) => v == null)) body = <p className="text-sm opacity-60">No archive data for this location.</p>;
    else {
      const rows = [4, 5, 6, 7, 8, 9, 10].map((i, k) => ({
        day: d.time[i].slice(5),
        now: r1(cv((d.temperature_2m_max[i] + d.temperature_2m_min[i]) / 2)),
        last: r1(cv(m[k])),
      }));
      const diff = mean(rows.map((r) => r.now - r.last));
      body = (
        <>
          <p className="text-3xl font-light">{Math.abs(diff) < 0.5 ? "About the same" : `${Math.abs(diff).toFixed(1)}°${tl} ${diff > 0 ? "hotter" : "cooler"}`}</p>
          <p className="text-xs opacity-60 mb-3">than the same week last year · today's high {Math.round(cv(d.temperature_2m_max[7]))}° vs {Math.round(cv(s.data.max[3]))}° last year</p>
          <div className="h-36 min-w-0">
            <ResponsiveContainer>
              <LineChart data={rows}>
                <CartesianGrid stroke="currentColor" strokeOpacity={0.1} vertical={false} />
                <XAxis dataKey="day" tick={tick} stroke="none" />
                <YAxis tick={tick} stroke="none" domain={["auto", "auto"]} width={30} />
                <Tooltip contentStyle={tip} />
                <Line type="monotone" dataKey="now" name="This year" stroke="#38bdf8" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="last" name="Last year" stroke="#a78bfa" strokeWidth={2} strokeDasharray="5 5" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] mt-2"><span className="text-sky-400">— This year</span> &nbsp; <span className="text-violet-400">-- Last year</span> · daily average, ±3 days around today</p>
        </>
      );
    }
  }
  return <div ref={s.ref}><Title icon={HistIcon}>Compared to last year</Title>{body}</div>;
}

/* ---------- 2. Hourly UV + safe sun time ---------- */
const UVC = [[3, "Low", "#22c55e"], [6, "Moderate", "#eab308"], [8, "High", "#f97316"], [11, "Very high", "#ef4444"], [99, "Extreme", "#a855f7"]];
const uvc = (v) => UVC.find(([m]) => v < m);
const MED = [200, 300, 450, 600];
const TIPS = ["No protection needed for most people.", "Sunglasses and sunscreen recommended.", "SPF 30+, cover up, seek shade at midday.", "Avoid midday sun. SPF 50+, hat and long sleeves."];

export function UVCard({ lat, lon, now }) {
  const s = useExtra("uv", lat, lon);
  const [sk, setSk] = useState(1);
  let body = <Wait s={s} />;
  if (s.data) {
    const day = now.slice(0, 10), hr = now.slice(0, 13);
    const pts = s.data.t.map((t, i) => ({ t, h: t.slice(11, 16), uv: s.data.uv[i] ?? 0 })).filter((p) => p.t.startsWith(day));
    const cur = pts.find((p) => p.t.startsWith(hr))?.uv ?? 0;
    const pk = pts.reduce((a, p) => (p.uv > a.uv ? p : a), { uv: 0, h: "--" });
    const prot = pts.filter((p) => p.uv >= 3);
    const [, lvl, col] = uvc(cur);
    const burn = cur < 0.5 ? null : Math.round(MED[sk] / (cur * 1.5));
    const show = pts.filter((p) => +p.h.slice(0, 2) >= 5 && +p.h.slice(0, 2) <= 19);
    body = (
      <div className="grid gap-5 md:grid-cols-[15rem_1fr]">
        <div>
          <p className="text-6xl font-extralight leading-none">{cur.toFixed(1)}</p>
          <p className="mt-1 font-medium" style={{ color: col }}>{lvl} UV now</p>
          <div className="tile p-3 mt-4 text-sm space-y-1.5">
            <p>Peak <b>{pk.uv.toFixed(1)}</b> at {pk.h}</p>
            <p>Protection needed <b>{prot.length ? `${prot[0].h}–${String(+prot.at(-1).h.slice(0, 2) + 1).padStart(2, "0")}:00` : "none today"}</b></p>
            <p>{burn == null ? "No sunburn risk right now" : <>Burns in ~<b>{burn} min</b> unprotected</>}</p>
          </div>
          <div className="flex items-center gap-2 mt-3 text-xs"><span className="opacity-60">Skin type</span><Seg opts={["I", "II", "III", "IV"].map((l, i) => [i, l])} val={sk} on={setSk} /></div>
          <p className="text-xs opacity-60 mt-3">{TIPS[cur < 3 ? 0 : cur < 6 ? 1 : cur < 8 ? 2 : 3]}</p>
        </div>
        <div className="h-56 min-w-0">
          <ResponsiveContainer>
            <BarChart data={show}>
              <CartesianGrid stroke="currentColor" strokeOpacity={0.1} vertical={false} />
              <XAxis dataKey="h" tick={tick} stroke="none" interval={1} tickFormatter={(v) => v.slice(0, 2)} />
              <YAxis tick={tick} stroke="none" width={26} />
              <Tooltip contentStyle={tip} cursor={{ fill: "rgba(255,255,255,.06)" }} formatter={(v) => [v.toFixed(1), "UV index"]} />
              <Bar dataKey="uv" radius={[6, 6, 0, 0]}>{show.map((p) => <BC key={p.t} fill={uvc(p.uv)[2]} fillOpacity={p.t.startsWith(hr) ? 1 : 0.7} />)}</Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  }
  return <div ref={s.ref}><Title icon={Sun}>UV index · today</Title>{body}</div>;
}

/* ---------- 3. Marine / surf ---------- */
export const BEACHES = [
  ["Mirissa", 5.88, 80.46, "Nov–Apr"], ["Weligama", 5.9, 80.43, "Nov–Apr"], ["Unawatuna", 5.93, 80.24, "Nov–Apr"],
  ["Hikkaduwa", 6.14, 79.98, "Nov–Apr"], ["Bentota", 6.42, 79.88, "Nov–Apr"], ["Negombo", 7.22, 79.7, "Nov–Apr"],
  ["Arugam Bay", 6.84, 81.95, "May–Oct"], ["Trincomalee", 8.6, 81.35, "Mar–Sep"], ["Kalpitiya", 8.23, 79.6, "May–Oct"],
];
export const near = (lat, lon) =>
  BEACHES.map((b, i) => [i, Math.hypot(b[1] - lat, (b[2] - lon) * Math.cos((lat * Math.PI) / 180)) * 111]).sort((a, b) => a[1] - b[1])[0];
const DIR = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

export function Surf({ lat, lon, name, now }) {
  const [sel, setSel] = useState(null);
  useEffect(() => setSel(null), [lat, lon]);
  const [ni, nd] = near(lat, lon);
  const idx = sel ?? (nd < 150 ? ni : -1);
  const [bn, blat, blon, season] = idx >= 0 ? BEACHES[idx] : [name, lat, lon, null];
  const s = useExtra("marine", blat, blon);

  let body = <Wait s={s} h="h-56" />;
  if (s.data) {
    const D = s.data, i0 = Math.max(0, D.t.findIndex((t) => t.startsWith(now.slice(0, 13))));
    const w = D.wh[i0];
    if (w == null) body = <p className="text-sm opacity-60">No ocean data at this point (inland or a lake). Pick a beach above.</p>;
    else {
      const rows = D.t.slice(i0, i0 + 24).map((t, k) => ({ h: t.slice(11, 16), wave: D.wh[i0 + k], swell: D.sh[i0 + k] }));
      const size = w < 0.5 ? "Flat" : w < 1 ? "Small" : w < 1.5 ? "Fun" : w < 2.5 ? "Good" : w < 3.5 ? "Big" : "Very big";
      const swim = w < 1 ? ["Low", "#22c55e"] : w < 2 ? ["Moderate", "#eab308"] : ["High", "#ef4444"];
      const sp = D.sp[i0] ?? 0, qual = sp >= 10 ? "Groundswell, clean" : sp >= 7 ? "Mixed swell" : "Wind chop";
      const big = rows.reduce((a, r) => ((r.swell ?? 0) > (a.swell ?? 0) ? r : a), rows[0]);
      body = (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <Tile k="Waves" v={`${w.toFixed(1)} m · ${size}`} />
            <Tile k="Swell" v={`${(D.sh[i0] ?? 0).toFixed(1)} m @ ${Math.round(sp)} s`} />
            <Tile k="From" v={`${DIR[Math.round((D.wd[i0] ?? 0) / 45) % 8]} · ${qual}`} />
            <Tile k="Swim / rip risk" v={swim[0]} c={swim[1]} />
          </div>
          <div className="h-44 min-w-0">
            <ResponsiveContainer>
              <ComposedChart data={rows}>
                <defs><linearGradient id="wv" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#38bdf8" stopOpacity={0.55} /><stop offset="100%" stopColor="#38bdf8" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke="currentColor" strokeOpacity={0.1} vertical={false} />
                <XAxis dataKey="h" tick={tick} stroke="none" interval={3} />
                <YAxis tick={tick} stroke="none" width={28} unit="m" />
                <Tooltip contentStyle={tip} />
                <Area type="monotone" dataKey="wave" name="Wave height (m)" stroke="#38bdf8" strokeWidth={2.5} fill="url(#wv)" />
                <Line type="monotone" dataKey="swell" name="Swell (m)" stroke="#f472b6" strokeWidth={2} strokeDasharray="5 5" dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs opacity-60 mt-3">Biggest swell next 24 h around {big.h}.{season ? ` Best season for ${bn}: ${season}.` : ""} Always swim between flags.</p>
        </>
      );
    }
  }
  return (
    <div ref={s.ref}>
      <Title icon={Waves} right={
        <select value={idx} onChange={(e) => setSel(+e.target.value)} className="field !pl-3 !py-1.5 !w-auto text-sm" aria-label="Beach">
          <option value={-1}>{name} (current)</option>
          {BEACHES.map((b, i) => <option key={b[0]} value={i}>{b[0]}</option>)}
        </select>
      }>{`Surf & sea · ${bn}`}</Title>
      {body}
    </div>
  );
}

/* ---------- 4. Heatmap ---------- */
export function Heatmap({ hourly, now, cv, tl }) {
  const [m, setM] = useState("t");
  const s0 = Math.max(0, hourly.time.findIndex((t) => t.startsWith(now.slice(0, 10))));
  const vals = Array.from({ length: 7 }, (_, r) =>
    Array.from({ length: 24 }, (_, h) => (m === "t" ? hourly.temperature_2m : hourly.precipitation_probability)[s0 + r * 24 + h] ?? null));
  const flat = vals.flat().filter((v) => v != null);
  const lo = Math.min(...flat), hi = Math.max(...flat), nowH = +now.slice(11, 13);
  const col = (v) => {
    if (v == null) return "rgba(127,150,190,.1)";
    const k = (v - lo) / (hi - lo || 1);
    return m === "t" ? `hsl(${220 - k * 220} 85% ${42 + k * 8}%)` : `rgba(56,189,248,${0.06 + (v / 100) * 0.9})`;
  };
  const fmt = (v) => (v == null ? "–" : m === "t" ? `${Math.round(cv(v))}°${tl}` : `${v}%`);
  return (
    <div>
      <Title icon={LayoutGrid} right={<Seg opts={[["t", "Temp"], ["r", "Rain %"]]} val={m} on={setM} />}>7-day heatmap</Title>
      <div className="overflow-x-auto noscroll">
        <div className="min-w-[640px]">
          <div className="grid gap-[3px]" style={{ gridTemplateColumns: "2.8rem repeat(24, minmax(0,1fr))" }}>
            <span />
            {Array.from({ length: 24 }, (_, h) => <span key={h} className="text-[10px] text-center opacity-55">{h % 3 === 0 ? h : ""}</span>)}
            {vals.map((row, r) => (
              <Fragment key={r}>
                <span className="text-xs opacity-70 self-center">{r === 0 ? "Today" : new Date(hourly.time[s0 + r * 24]).toLocaleDateString("en", { weekday: "short" })}</span>
                {row.map((v, h) => (
                  <div key={h} title={`${String(h).padStart(2, "0")}:00 · ${fmt(v)}`} className="h-7 rounded-[5px]"
                    style={{ background: col(v), outline: r === 0 && h === nowH ? "2px solid #fff" : "none", outlineOffset: -1 }} />
                ))}
              </Fragment>
            ))}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3 mt-4 text-xs opacity-70">
        <span>{m === "t" ? fmt(lo) : "0%"}</span>
        <span className="h-2 flex-1 max-w-xs rounded" style={{ background: m === "t" ? "linear-gradient(90deg,hsl(220 85% 42%),hsl(120 85% 46%),hsl(0 85% 50%))" : "linear-gradient(90deg,rgba(56,189,248,.06),rgba(56,189,248,.96))" }} />
        <span>{m === "t" ? fmt(hi) : "100%"}</span>
        <span className="ml-auto hidden sm:block">White outline = now · hover a cell for the value</span>
      </div>
    </div>
  );
}

/* ---------- 5. Prediction ---------- */
const CFG = {
  temp: { u: (tl) => `°${tl}`, lo: -Infinity, hi: Infinity },
  rain: { u: () => " mm", lo: 0, hi: Infinity },
  hum: { u: () => "%", lo: 0, hi: 100 },
};
const TODAY = 14;

export function Trend({ lat, lon, cv, tl }) {
  const s = useExtra("trend", lat, lon);
  const [m, setM] = useState("temp");
  const c = CFG[m], u = c.u(tl);
  let body = <Wait s={s} h="h-72" />;
  if (s.data && s.data[m]) {
    const D = s.data, y = D[m].map((v) => r1(m === "temp" ? cv(v ?? 0) : v ?? 0)), n = y.length;
    const { p, sd } = holt(y, 3, c.lo, c.hi), ma = movAvg(y, 3);
    const rows = y.map((v, i) => ({ day: D.t[i].slice(5), actual: i <= TODAY ? v : null, fcst: i >= TODAY ? v : null, ma: r1(ma[i]) }));
    rows[n - 1] = { ...rows[n - 1], pred: y[n - 1], lo: y[n - 1], span: 0 };
    const last = new Date(D.t[n - 1] + "T00:00:00Z");
    p.forEach((q, i) => rows.push({ day: new Date(last.getTime() + (i + 1) * 864e5).toISOString().slice(5, 10), pred: r1(q.v), lo: r1(q.lo), span: r1(q.hi - q.lo) }));
    const up = p[2].v - y[n - 1];
    body = (
      <>
        <div className="h-72 min-w-0">
          <ResponsiveContainer>
            <ComposedChart data={rows}>
              <CartesianGrid stroke="currentColor" strokeOpacity={0.1} vertical={false} />
              <XAxis dataKey="day" tick={tick} stroke="none" interval={2} />
              <YAxis tick={tick} stroke="none" domain={["auto", "auto"]} width={34} />
              <Tooltip contentStyle={tip} />
              <Area dataKey="lo" stackId="b" stroke="none" fill="transparent" tooltipType="none" isAnimationActive={false} />
              <Area dataKey="span" stackId="b" stroke="none" fill="#f472b6" fillOpacity={0.25} tooltipType="none" isAnimationActive={false} />
              <Line type="monotone" dataKey="actual" name="Past" stroke="#a78bfa" strokeWidth={2.5} dot={false} connectNulls />
              <Line type="monotone" dataKey="fcst" name="Forecast" stroke="#38bdf8" strokeWidth={2.5} dot={false} connectNulls />
              <Line type="monotone" dataKey="ma" name="3-day average" stroke="#fbbf24" strokeWidth={1.5} strokeDasharray="2 4" dot={false} />
              <Line type="monotone" dataKey="pred" name="Predicted" stroke="#f472b6" strokeWidth={2.5} strokeDasharray="6 6" dot={false} connectNulls />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <div className="grid sm:grid-cols-2 gap-3 mt-3 text-sm">
          <p className="tile p-3">Days 8–10: <b>{p.map((q) => `${Math.round(q.v)}${u}`).join(" → ")}</b> <span className="opacity-60">({Math.round(p[2].lo)}–{Math.round(p[2].hi)}{u} range on day 10)</span></p>
          <p className="tile p-3">Trend <b>{Math.abs(up) < 0.5 ? "steady" : up > 0 ? "rising" : "falling"}</b> · typical model error ±{sd.toFixed(1)}{u}</p>
        </div>
        <p className="text-[11px] opacity-50 mt-2">Past 14 days + 7-day forecast, extended 3 days with damped-trend smoothing. Pink band = 80% range. Beyond the forecast this is statistical, not a weather model.</p>
      </>
    );
  }
  return <div ref={s.ref}><Title icon={TrendingUp} right={<Seg opts={[["temp", "Temp"], ["rain", "Rain"], ["hum", "Humidity"]]} val={m} on={setM} />}>Trend & prediction</Title>{body}</div>;
}

/* ---------- 6. Alerts + cyclone ---------- */
const lvl = (v, [a, b, c]) => (v >= c ? 3 : v >= b ? 2 : v >= a ? 1 : 0);
const LV = [["Low", "#22c55e"], ["Watch", "#eab308"], ["Warning", "#f97316"], ["Severe", "#ef4444"]];
const LINKS = [
  ["Dept. of Meteorology, Sri Lanka", "https://meteo.gov.lk"],
  ["Disaster Management Centre", "https://www.dmc.gov.lk"],
  ["IMD cyclone bulletins (RSMC New Delhi)", "https://rsmcnewdelhi.imd.gov.in"],
  ["JTWC tropical cyclone warnings", "https://www.metoc.navy.mil/jtwc/jtwc.html"],
  ["Windy: storm tracker", "https://www.windy.com"],
];

export function AlertsCard({ c, d, hours }) {
  const rain2 = (d.precipitation_sum[7] || 0) + (d.precipitation_sum[8] || 0);
  const storm = hours.slice(0, 24).some((x) => x.code >= 95);
  const pr = lvl(1013 - c.pressure_msl, [7, 11, 17]), gu = lvl(c.wind_gusts_10m, [40, 60, 90]);
  const rows = [
    ["Rain · today + tomorrow", `${rain2.toFixed(0)} mm`, lvl(rain2, [25, 50, 100])],
    ["Wind gusts", `${Math.round(c.wind_gusts_10m)} km/h`, gu],
    ["Sea-level pressure", `${Math.round(c.pressure_msl)} hPa`, pr],
    ["Thunderstorm · 24 h", storm ? "Expected" : "None", storm ? 2 : 0],
  ];
  const top = Math.max(...rows.map((r) => r[2]));
  const cyc = pr >= 2 && gu >= 1 && c.wind_gusts_10m >= 50;
  return (
    <div>
      <Title icon={ShieldAlert} right={<span className="text-[11px] px-2 py-0.5 rounded-full" style={{ background: LV[top][1] + "26", color: LV[top][1] }}>{LV[top][0]}</span>}>Alerts & cyclone</Title>
      <div className="space-y-2">
        {rows.map(([k, v, l]) => (
          <div key={k} className="tile flex items-center gap-3 px-3 py-2.5 text-sm">
            <span className="size-2.5 rounded-full shrink-0" style={{ background: LV[l][1] }} />
            <span className="flex-1 min-w-0 truncate">{k}</span>
            <span className="opacity-70 tabular-nums">{v}</span>
            <span className="text-[11px] w-14 text-right" style={{ color: LV[l][1] }}>{LV[l][0]}</span>
          </div>
        ))}
      </div>
      <p className={`text-sm rounded-xl p-3 mt-3 ${cyc ? "bg-orange-500/15 text-orange-200" : "tile opacity-80"}`}>
        {cyc ? "Low pressure with strong winds here. A tropical disturbance is possible. Check the official bulletins below." : "No cyclone signal in local data. Systems still out at sea won't show here, so check IMD / JTWC."}
      </p>
      <div className="mt-3 space-y-1">
        {LINKS.map(([t, h]) => (
          <a key={h} href={h} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm px-2 py-1.5 rounded-lg hover:bg-white/10 text-sky-300">
            <ExternalLink size={13} className="shrink-0" /><span className="truncate">{t}</span>
          </a>
        ))}
      </div>
      <p className="text-[11px] opacity-50 mt-2">Emergency hotline (DMC): 117. Cyclone seasons: Oct–Dec and Apr–May. Indicators are model-based; only the Met Department issues official warnings.</p>
    </div>
  );
}