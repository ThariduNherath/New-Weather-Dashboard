"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { MapPin, Star, Plus, Share2, Droplets, Wind, Gauge, Sun, CloudRain, Thermometer, TriangleAlert, Scale, Radar, Leaf, Compass, Calendar, Clock, Sunrise, Sunset, Waves } from "lucide-react";
import Navbar, { Places } from "./Navbar";
import TiltCard from "./TiltCard";
import Counter from "./Counter";
import Compare from "./Compare";
import WIcon from "./WIcon";
import { WindCompass, SunArc } from "./Widgets";
import DashboardSkeleton, { ErrorScreen } from "./Skeleton";
import StatusBar from "./StatusBar";
import Activities from "./Activities";
import Nowcast from "./Nowcast";
import { YearCompare, UVCard, Surf, Heatmap, Trend, AlertsCard } from "./DataCards";
import { LayoutProvider, Cell } from "./Layout";
import Tools, { PullRefresh } from "./Tools";
import { usePerf } from "../lib/perf";
import { shareCard } from "../lib/share";
import { getWeather, wmo, aqiLabel, kind, moon, alertsFor, useLocal } from "../lib/weather";

const Sky = dynamic(() => import("./Sky"), { ssr: false });
const Hero3D = dynamic(() => import("./Hero3D"), { ssr: false });
const RadarMap = dynamic(() => import("./RadarMap"), { ssr: false });
const WindMap = dynamic(() => import("./WindMap"), { ssr: false });

const tip = { background: "rgba(10,18,38,.95)", color: "#fff", border: 0, borderRadius: 12 };
const tickStyle = { fill: "currentColor", fontSize: 11, opacity: 0.7 };
const mask = "radial-gradient(circle at 55% 50%, #000 52%, transparent 72%)";

const Title = ({ icon: I, children }) => (
  <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest opacity-70 mb-4"><I size={15} />{children}</h2>
);

export default function Dashboard() {
  const [place, setPlace] = useLocal("w3d-place", { name: "Maharagama", latitude: 6.848, longitude: 79.926 });
  const [units, setUnits] = useLocal("w3d-units", { t: "C", w: "kmh" });
  const [fav, setFav] = useLocal("w3d-fav", []);
  const [recent, setRecent] = useLocal("w3d-recent", []);
  const [cmp, setCmp] = useLocal("w3d-cmp", []);
  const [data, setData] = useState(null);
  const [err, setErr] = useState(false);

  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState(true);
  const [now, setNow] = useState(0);
  const [tick, setTick] = useState(0);
  const force = useRef(false);
  const retry = () => { force.current = true; setTick((t) => t + 1); };

  const perf = usePerf();
  const mainRef = useRef(null);
  const vk = data?.weather?.latitude != null ? `${data.weather.latitude},${data.weather.longitude}` : place.name;
  useEffect(() => {
    if (perf.reduced || !mainRef.current) return;
    mainRef.current.animate(
      [{ opacity: 0, transform: "translateY(10px) scale(.995)" }, { opacity: 1, transform: "none" }],
      { duration: 650, easing: "cubic-bezier(.2,.7,.2,1)" }
    );
  }, [vk, perf.reduced]);

  useEffect(() => {
    let off = false;
    const load = () => {
      const f = force.current; force.current = false;
      setBusy(true);
      getWeather(place.latitude, place.longitude, f)
        .then((d) => { if (!off) { setData(d); setErr(false); } })
        .catch(() => { if (!off) setErr(true); })
        .finally(() => { if (!off) setBusy(false); });
    };
    load();
    const t = setInterval(load, 300000);
    return () => { off = true; clearInterval(t); };
  }, [place.latitude, place.longitude, tick]);

  useEffect(() => {
    setNow(Date.now());
    setOnline(navigator.onLine);
    const on = () => { setOnline(true); retry(); }, off = () => setOnline(false);
    addEventListener("online", on); addEventListener("offline", off);
    const c = setInterval(() => setNow(Date.now()), 30000);
    return () => { removeEventListener("online", on); removeEventListener("offline", off); clearInterval(c); };
  }, []);

  const pk = (p) => `${(+p.latitude).toFixed(1)},${(+p.longitude).toFixed(1)}`;
  const choose = (p) => {
    const np = { name: p.name, sub: p.sub, latitude: p.latitude, longitude: p.longitude };
    setPlace(np);
    setRecent([np, ...recent.filter((x) => pk(x) !== pk(np))].slice(0, 6));
  };

  if (!data?.weather?.current)
    return err || !online
      ? <ErrorScreen offline={!online} busy={busy} onRetry={retry} />
      : <DashboardSkeleton />;

  const { weather: w, air } = data;
  const c = w.current, d = w.daily;
  const k = kind(c.weather_code), isDay = c.is_day === 1;
  const light = false;
  const cv = (v) => (units.t === "F" ? v * 1.8 + 32 : v);
  const wv = (v) => (units.w === "mph" ? v * 0.621371 : v);
  const wl = units.w === "mph" ? "mph" : "km/h";
  const label = wmo(c.weather_code)[1];
  const share = () => shareCard({
    name: place.name, temp: Math.round(cv(c.temperature_2m)), label, kind: k, day: isDay,
    hi: Math.round(cv(d.temperature_2m_max[7])), lo: Math.round(cv(d.temperature_2m_min[7])),
    stats: [["Humidity", `${c.relative_humidity_2m}%`], ["Wind", `${Math.round(wv(c.wind_speed_10m))} ${wl}`], ["UV", d.uv_index_max[7]], ["Rain", `${d.precipitation_sum[7]} mm`]],
  });
  const [aq, aqColor] = aqiLabel(air.current?.us_aqi);
  const aqi = air.current?.us_aqi ?? 0;

  const s = Math.max(0, w.hourly.time.findIndex((t) => t >= c.time.slice(0, 13)));
  const h48 = w.hourly.time.slice(s, s + 48).map((t, i) => ({
    t, h: t.slice(11, 16),
    temp: w.hourly.temperature_2m[s + i],
    rain: w.hourly.precipitation_probability[s + i],
    code: w.hourly.weather_code[s + i],
  }));
  const chart24 = h48.slice(0, 24).map((x) => ({ h: x.h, temp: +cv(x.temp).toFixed(1) }));

  const ms = (x) => new Date(x).getTime();
  const hm = (x) => new Date(x).toTimeString().slice(0, 5);
  const sr = ms(d.sunrise[7]), ss = ms(d.sunset[7]), f = (ms(c.time) - sr) / (ss - sr);
  const mo = moon();
  const al = alertsFor(c, d, h48, aqi);
  const rainChance = Math.max(...h48.slice(0, 12).map((x) => x.rain || 0));
  const advice =
    rainChance > 60 ? "High chance of rain. Carry an umbrella." :
    d.uv_index_max[7] > 8 ? "Very high UV. Use sunscreen." :
    c.temperature_2m > 33 ? "Hot outside. Stay hydrated." : "Pleasant conditions. Enjoy your day.";

  const isFav = fav.some((x) => x.name === place.name);
  const toggleFav = () => setFav(isFav ? fav.filter((x) => x.name !== place.name) : [...fav, place].slice(-8));
  const addCmp = () => !cmp.some((x) => x.name === place.name) && setCmp([...cmp, place].slice(-3));

  const stats = [
    [Droplets, "Humidity", <><Counter value={c.relative_humidity_2m} />%</>],
    [Wind, "Wind", <><Counter value={wv(c.wind_speed_10m)} /> <small className="text-sm opacity-60">{wl}</small></>],
    [Gauge, "Pressure", <><Counter value={c.pressure_msl} /> <small className="text-sm opacity-60">hPa</small></>],
    [Sun, "UV Index", <Counter value={d.uv_index_max[7]} dec={1} />],
    [CloudRain, "Rain today", <><Counter value={d.precipitation_sum[7]} dec={1} /> <small className="text-sm opacity-60">mm</small></>],
    [Thermometer, "Feels like", <><Counter value={cv(c.apparent_temperature)} />°</>],
  ];
  const next7 = d.time.map((t, i) => ({ t, i })).slice(7);

  return (
    <LayoutProvider>
      <div className={`app ${light ? "theme-light" : "theme-dark"}`}>
        <PullRefresh onRefresh={retry} busy={busy} />
        <Sky kind={k} day={isDay} f={f} reduced={perf.reduced} lite={perf.lite} />

        <Navbar units={units} setUnits={setUnits} recent={recent} fav={fav} place={place} onPick={choose}
          onRemove={(p) => setRecent(recent.filter((x) => pk(x) !== pk(p)))} onClear={() => setRecent([])} />

        <main ref={mainRef} className="relative z-10 p-4 md:p-8 max-w-7xl mx-auto">
          <StatusBar data={data} err={err} online={online} busy={busy} now={now} onRetry={retry} />
          <Tools kind={k} wind={c.wind_speed_10m} perf={perf} />

          <Places place={place} fav={fav} recent={recent} onPick={choose}
            onRemove={(p) => setRecent(recent.filter((x) => pk(x) !== pk(p)))} onClear={() => setRecent([])} />

          <div className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-4 md:gap-5">
            {/* Hero */}
            <Cell id="hero" i={0} className="md:col-span-6 lg:col-span-5">
              <TiltCard className="overflow-hidden min-h-[380px] flex flex-col">
                <div className="absolute inset-y-0 right-[-18%] w-[85%] md:w-[70%] pointer-events-none" style={{ WebkitMaskImage: mask, maskImage: mask }}>
                  <Hero3D kind={k} day={isDay} lat={place.latitude} lon={place.longitude} perf={perf} />
                </div>
                <div className="relative z-10 flex-1 flex flex-col">
                  <div className="flex items-center justify-between">
                    <p className="flex items-center gap-1.5 text-sm opacity-80"><MapPin size={15} />{place.name}</p>
                    <div className="flex">
                      <button onClick={toggleFav} aria-label="Favorite" className="p-2"><Star size={18} fill={isFav ? "#facc15" : "none"} color={isFav ? "#facc15" : "currentColor"} /></button>
                      <button onClick={addCmp} aria-label="Add to compare" className="p-2"><Plus size={18} /></button>
                      <button onClick={share} aria-label="Share" className="p-2"><Share2 size={18} /></button>
                    </div>
                  </div>
                  <p className="mt-6 text-8xl md:text-9xl font-extralight tracking-tighter leading-none"><Counter value={cv(c.temperature_2m)} />°</p>
                  <p className="mt-3 flex items-center gap-2 text-xl"><WIcon code={c.weather_code} day={isDay} size={26} />{label}</p>
                  <p className="text-sm opacity-60 mt-1">Feels like {Math.round(cv(c.apparent_temperature))}° · H {Math.round(cv(d.temperature_2m_max[7]))}° L {Math.round(cv(d.temperature_2m_min[7]))}°</p>
                  <p className="mt-auto pt-6"><span className="tile inline-block text-sm px-4 py-2.5 backdrop-blur-md">{advice}</span></p>
                </div>
              </TiltCard>
            </Cell>

            {/* Stats */}
            <Cell id="stats" i={1} className="md:col-span-6 lg:col-span-7">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 md:gap-5">
                {stats.map(([I, t, v]) => (
                  <TiltCard key={t}>
                    <p className="flex items-center gap-2 text-xs uppercase tracking-wider opacity-60"><I size={15} />{t}</p>
                    <p className="text-3xl font-light mt-3">{v}</p>
                  </TiltCard>
                ))}
              </div>
            </Cell>

            {/* Nowcast & Activities */}
            <Cell id="nowcast" i={2} className="md:col-span-6 lg:col-span-5">
              <TiltCard flat><Nowcast lat={place.latitude} lon={place.longitude} now={c.time} demo={!!data.demo} hours={h48} /></TiltCard>
            </Cell>
            <Cell id="activity" i={3} className="md:col-span-6 lg:col-span-7">
              <TiltCard flat><Activities h={h48} c={c} d={d} aqi={aqi} sr={sr} ss={ss} /></TiltCard>
            </Cell>

            {/* Alerts */}
            {al.length > 0 && (
              <Cell i={4} className="md:col-span-6 lg:col-span-12">
                <div className="flex flex-wrap gap-3 !h-auto">
                  {al.map((a) => (
                    <div key={a.text} className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm border backdrop-blur-md" style={{ borderColor: a.color + "66", background: a.color + "1a" }}>
                      <TriangleAlert size={16} color={a.color} />{a.text}
                    </div>
                  ))}
                </div>
              </Cell>
            )}

            {/* 48h */}
            <Cell id="h48" i={5} className="md:col-span-6 lg:col-span-12">
              <TiltCard flat>
                <Title icon={Clock}>Next 48 hours</Title>
                <div className="flex gap-3 overflow-x-auto pb-3 snap-x">
                  {h48.map((h, i) => {
                    const hr = +h.h.slice(0, 2);
                    return (
                      <div key={h.t} className="tile snap-start shrink-0 w-[4.5rem] text-center p-3">
                        <p className="text-xs opacity-70">{i === 0 ? "Now" : h.h}</p>
                        <WIcon code={h.code} day={hr >= 6 && hr < 19} size={26} className="mx-auto my-2" />
                        <p className="font-medium">{Math.round(cv(h.temp))}°</p>
                        <p className="flex items-center justify-center gap-0.5 text-[11px] text-sky-400 mt-1"><Droplets size={10} />{h.rain ?? 0}%</p>
                      </div>
                    );
                  })}
                </div>
              </TiltCard>
            </Cell>

            {/* 24h chart */}
            <Cell id="chart" i={6} className="md:col-span-6 lg:col-span-8">
              <TiltCard flat>
                <Title icon={Thermometer}>Temperature · 24h</Title>
                <div className="h-64">
                  <ResponsiveContainer>
                    <AreaChart data={chart24}>
                      <defs>
                        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.6} />
                          <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="currentColor" strokeOpacity={0.1} vertical={false} />
                      <XAxis dataKey="h" tick={tickStyle} stroke="none" interval={3} />
                      <YAxis tick={tickStyle} stroke="none" domain={["auto", "auto"]} />
                      <Tooltip contentStyle={tip} />
                      <Area type="monotone" dataKey="temp" stroke="#38bdf8" strokeWidth={2.5} fill="url(#g)" name={`Temp °${units.t}`} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </TiltCard>
            </Cell>

            {/* AQI */}
            <Cell id="aqi" i={7} className="md:col-span-6 lg:col-span-4">
              <TiltCard className="flex flex-col items-center">
                <div className="self-start"><Title icon={Leaf}>Air quality</Title></div>
                <svg viewBox="0 0 120 120" className="w-36">
                  <circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth="8" />
                  <circle cx="60" cy="60" r="52" fill="none" stroke={aqColor} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(Math.min(aqi, 300) / 300) * 326.7} 400`} transform="rotate(-90 60 60)" style={{ transition: "stroke-dasharray 1s" }} />
                  <text x="60" y="69" textAnchor="middle" fontSize="28" fontWeight="300" fill="currentColor">{air.current?.us_aqi ?? "--"}</text>
                </svg>
                <p className="mt-2 font-medium" style={{ color: aqColor }}>{aq}</p>
                <p className="text-xs opacity-60">PM2.5 · {air.current?.pm2_5} µg/m³</p>
              </TiltCard>
            </Cell>

            {/* Wind / Sun / Moon */}
            <Cell id="wind" i={8} className="md:col-span-2 lg:col-span-4">
              <TiltCard><Title icon={Compass}>Wind</Title>
                <WindCompass dir={c.wind_direction_10m} speed={wv(c.wind_speed_10m)} gust={wv(c.wind_gusts_10m)} unit={wl} />
              </TiltCard>
            </Cell>
            <Cell id="sun" i={9} className="md:col-span-2 lg:col-span-4">
              <TiltCard><Title icon={Sun}>Sun path</Title>
                <SunArc f={f} sr={hm(sr)} ss={hm(ss)} />
              </TiltCard>
            </Cell>
            <Cell id="moon" i={10} className="md:col-span-2 lg:col-span-4">
              <TiltCard className="text-center"><div className="text-left"><Title icon={Sun}>Moon & golden hour</Title></div>
                <p className="text-5xl">{mo.icon}</p>
                <p className="font-medium mt-2">{mo.name}</p>
                <p className="text-xs opacity-60">{mo.lit}% illuminated</p>
                <div className="tile mt-4 p-3 text-sm space-y-1.5 text-left">
                  <p className="flex items-center gap-2"><Sunrise size={15} />{hm(sr)} – {hm(sr + 36e5)}</p>
                  <p className="flex items-center gap-2"><Sunset size={15} />{hm(ss - 36e5)} – {hm(ss)}</p>
                </div>
              </TiltCard>
            </Cell>

            {/* Wind map */}
            <Cell id="windmap" i={11} className="md:col-span-6 lg:col-span-12">
              <TiltCard flat><Title icon={Waves}>Live wind flow</Title>
                <WindMap lat={place.latitude} lon={place.longitude} />
              </TiltCard>
            </Cell>

            {/* Radar */}
            <Cell id="radar" i={12} className="md:col-span-6 lg:col-span-8">
              <TiltCard flat><Title icon={Radar}>Live radar & satellite</Title>
                <RadarMap lat={place.latitude} lon={place.longitude} />
              </TiltCard>
            </Cell>

            {/* Compare */}
            <Cell id="compare" i={13} className="md:col-span-6 lg:col-span-4">
              <TiltCard flat><Title icon={Scale}>Compare cities</Title>
                <Compare cities={cmp} onRemove={(n) => setCmp(cmp.filter((x) => x.name !== n))} cv={cv} wv={wv} wl={wl} tl={units.t} />
              </TiltCard>
            </Cell>

            {/* UV, History, Surf, Met Alerts, Heatmap & Trend */}
            <Cell id="uv" i={13} className="md:col-span-6 lg:col-span-8">
              <TiltCard flat><UVCard lat={place.latitude} lon={place.longitude} now={c.time} /></TiltCard>
            </Cell>
            <Cell id="history" i={14} className="md:col-span-6 lg:col-span-4">
              <TiltCard flat><YearCompare lat={place.latitude} lon={place.longitude} d={d} cv={cv} tl={units.t} /></TiltCard>
            </Cell>
            <Cell id="surf" i={15} className="md:col-span-6 lg:col-span-7">
              <TiltCard flat><Surf lat={place.latitude} lon={place.longitude} name={place.name} now={c.time} /></TiltCard>
            </Cell>
            <Cell id="met" i={16} className="md:col-span-6 lg:col-span-5">
              <TiltCard flat><AlertsCard c={c} d={d} hours={h48} /></TiltCard>
            </Cell>
            <Cell id="heat" i={17} className="md:col-span-6 lg:col-span-12">
              <TiltCard flat><Heatmap hourly={w.hourly} now={c.time} cv={cv} tl={units.t} /></TiltCard>
            </Cell>
            <Cell id="trend" i={18} className="md:col-span-6 lg:col-span-12">
              <TiltCard flat><Trend lat={place.latitude} lon={place.longitude} cv={cv} tl={units.t} /></TiltCard>
            </Cell>
          </div>

          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest opacity-70 mt-10 mb-4"><Calendar size={15} />7-day forecast</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
            {next7.map(({ t, i }, n) => (
              <Cell key={t} i={n}>
                <TiltCard className="text-center">
                  <p className="text-sm opacity-70">{new Date(t).toLocaleDateString("en", { weekday: "short" })}</p>
                  <WIcon code={d.weather_code[i]} size={34} className="mx-auto my-3" />
                  <p className="font-medium">{Math.round(cv(d.temperature_2m_max[i]))}° <span className="opacity-50 font-normal">{Math.round(cv(d.temperature_2m_min[i]))}°</span></p>
                  <p className="flex items-center justify-center gap-1 text-xs opacity-60 mt-1"><Droplets size={11} />{d.precipitation_sum[i]} mm</p>
                </TiltCard>
              </Cell>
            ))}
          </div>
          <p className="text-center text-xs opacity-50 mt-10">Data: Open-Meteo · RainViewer · Esri · OpenStreetMap · refreshes every 5 min</p>
        </main>
      </div>
    </LayoutProvider>
  );
}