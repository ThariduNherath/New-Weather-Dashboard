"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { ResponsiveContainer, AreaChart, Area, ComposedChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { MapPin, Star, Plus, Droplets, Wind, Gauge, Sun, CloudRain, Thermometer, TriangleAlert, Scale, Radar, Leaf, Compass, Sparkles, Calendar, Clock, Sunrise, Sunset, Waves } from "lucide-react";
import Navbar, { Places } from "./Navbar";
import TiltCard from "./TiltCard";
import Counter from "./Counter";
import Compare from "./Compare";
import WIcon from "./WIcon";
import { WindCompass, SunArc } from "./Widgets";
import { getWeather, predict, wmo, aqiLabel, kind, moon, alertsFor, useLocal } from "../lib/weather";

const Sky = dynamic(() => import("./Sky"), { ssr: false });
const Hero3D = dynamic(() => import("./Hero3D"), { ssr: false });
const RadarMap = dynamic(() => import("./RadarMap"), { ssr: false });
const WindMap = dynamic(() => import("./WindMap"), { ssr: false });

const tip = { background: "rgba(10,18,38,.95)", color: "#fff", border: 0, borderRadius: 12 };
const tick = { fill: "currentColor", fontSize: 11, opacity: 0.7 };
const mask = "radial-gradient(circle at 55% 50%, #000 52%, transparent 72%)";

const Cell = ({ i = 0, className = "", children }) => (
  <div className={`rise [&>*]:h-full ${className}`} style={{ animationDelay: `${i * 70}ms` }}>{children}</div>
);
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

  useEffect(() => {
    let off = false;
    const load = () =>
      getWeather(place.latitude, place.longitude)
        .then((d) => { if (!off) { setData(d); setErr(false); } })
        .catch(() => { if (!off) setErr(true); });
    load();
    const t = setInterval(load, 300000);
    return () => { off = true; clearInterval(t); };
  }, [place.latitude, place.longitude]);

  const pk = (p) => `${(+p.latitude).toFixed(1)},${(+p.longitude).toFixed(1)}`;
  const choose = (p) => {
    const np = { name: p.name, sub: p.sub, latitude: p.latitude, longitude: p.longitude };
    setPlace(np);
    setRecent([np, ...recent.filter((x) => pk(x) !== pk(np))].slice(0, 6));
  };

  if (!data?.weather?.current)
    return (
      <div className="app theme-dark grid place-items-center">
        {err ? (
          <div className="text-center p-6">
            <p className="mb-1">Weather API rate limit hit.</p>
            <p className="text-sm opacity-60 mb-4">Wait about a minute, then retry.</p>
            <button onClick={() => location.reload()} className="card pill">Retry</button>
          </div>
        ) : <div className="size-10 rounded-full border-2 border-sky-400 border-t-transparent animate-spin" />}
      </div>
    );

  const { weather: w, air } = data;
  const c = w.current, d = w.daily;
  const k = kind(c.weather_code), isDay = c.is_day === 1;
  const light = false;
  const cv = (v) => (units.t === "F" ? v * 1.8 + 32 : v);
  const wv = (v) => (units.w === "mph" ? v * 0.621371 : v);
  const wl = units.w === "mph" ? "mph" : "km/h";
  const label = wmo(c.weather_code)[1];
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

  const maxes = d.temperature_2m_max;
  const pred = predict(maxes, 3);
  const trend = maxes.map((v, i) => ({
    day: d.time[i].slice(5),
    actual: i <= 7 ? +cv(v).toFixed(1) : null,
    forecast: i >= 7 ? +cv(v).toFixed(1) : null,
    predicted: i === maxes.length - 1 ? +cv(v).toFixed(1) : null,
  }));
  const lastDay = new Date(d.time[d.time.length - 1]);
  pred.forEach((v, i) => {
    const dt = new Date(lastDay); dt.setDate(dt.getDate() + i + 1);
    trend.push({ day: dt.toISOString().slice(5, 10), predicted: +cv(v).toFixed(1) });
  });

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
    <div className={`app ${light ? "theme-light" : "theme-dark"}`}>
      <Sky kind={k} day={isDay} f={f} />

      <Navbar units={units} setUnits={setUnits} recent={recent} fav={fav} place={place} onPick={choose}
        onRemove={(p) => setRecent(recent.filter((x) => pk(x) !== pk(p)))} onClear={() => setRecent([])} />

      <main className="relative z-10 p-4 md:p-8 max-w-7xl mx-auto">
        <Places place={place} fav={fav} recent={recent} onPick={choose}
          onRemove={(p) => setRecent(recent.filter((x) => pk(x) !== pk(p)))} onClear={() => setRecent([])} />

        <div className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-4 md:gap-5">
          {/* Hero */}
          <Cell i={0} className="md:col-span-6 lg:col-span-5">
            <TiltCard className="overflow-hidden min-h-[380px] flex flex-col">
              <div className="absolute inset-y-0 right-[-18%] w-[85%] md:w-[70%] pointer-events-none" style={{ WebkitMaskImage: mask, maskImage: mask }}>
                <Hero3D kind={k} day={isDay} lat={place.latitude} lon={place.longitude} />
              </div>
              <div className="relative z-10 flex-1 flex flex-col">
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-1.5 text-sm opacity-80"><MapPin size={15} />{place.name}</p>
                  <div className="flex">
                    <button onClick={toggleFav} aria-label="Favorite" className="p-2"><Star size={18} fill={isFav ? "#facc15" : "none"} color={isFav ? "#facc15" : "currentColor"} /></button>
                    <button onClick={addCmp} aria-label="Add to compare" className="p-2"><Plus size={18} /></button>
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
          <Cell i={1} className="md:col-span-6 lg:col-span-7">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 md:gap-5">
              {stats.map(([I, t, v]) => (
                <TiltCard key={t}>
                  <p className="flex items-center gap-2 text-xs uppercase tracking-wider opacity-60"><I size={15} />{t}</p>
                  <p className="text-3xl font-light mt-3">{v}</p>
                </TiltCard>
              ))}
            </div>
          </Cell>

          {/* Alerts */}
          {al.length > 0 && (
            <Cell i={2} className="md:col-span-6 lg:col-span-12">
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
          <Cell i={3} className="md:col-span-6 lg:col-span-12">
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
          <Cell i={4} className="md:col-span-6 lg:col-span-8">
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
                    <XAxis dataKey="h" tick={tick} stroke="none" interval={3} />
                    <YAxis tick={tick} stroke="none" domain={["auto", "auto"]} />
                    <Tooltip contentStyle={tip} />
                    <Area type="monotone" dataKey="temp" stroke="#38bdf8" strokeWidth={2.5} fill="url(#g)" name={`Temp °${units.t}`} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </TiltCard>
          </Cell>

          {/* AQI */}
          <Cell i={5} className="md:col-span-6 lg:col-span-4">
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
          <Cell i={6} className="md:col-span-2 lg:col-span-4">
            <TiltCard><Title icon={Compass}>Wind</Title>
              <WindCompass dir={c.wind_direction_10m} speed={wv(c.wind_speed_10m)} gust={wv(c.wind_gusts_10m)} unit={wl} />
            </TiltCard>
          </Cell>
          <Cell i={7} className="md:col-span-2 lg:col-span-4">
            <TiltCard><Title icon={Sun}>Sun path</Title>
              <SunArc f={f} sr={hm(sr)} ss={hm(ss)} />
            </TiltCard>
          </Cell>
          <Cell i={8} className="md:col-span-2 lg:col-span-4">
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
          <Cell i={9} className="md:col-span-6 lg:col-span-12">
            <TiltCard flat><Title icon={Waves}>Live wind flow</Title>
              <WindMap lat={place.latitude} lon={place.longitude} />
            </TiltCard>
          </Cell>

          {/* Radar */}
          <Cell i={10} className="md:col-span-6 lg:col-span-8">
            <TiltCard flat><Title icon={Radar}>Live rain radar</Title>
              <RadarMap lat={place.latitude} lon={place.longitude} />
            </TiltCard>
          </Cell>

          {/* Compare */}
          <Cell i={11} className="md:col-span-6 lg:col-span-4">
            <TiltCard flat><Title icon={Scale}>Compare cities</Title>
              <Compare cities={cmp} onRemove={(n) => setCmp(cmp.filter((x) => x.name !== n))} cv={cv} wv={wv} wl={wl} tl={units.t} />
            </TiltCard>
          </Cell>

          {/* Prediction */}
          <Cell i={12} className="md:col-span-6 lg:col-span-12">
            <TiltCard flat>
              <Title icon={Sparkles}>Trend & prediction</Title>
              <p className="text-xs opacity-60 -mt-2 mb-3">Past 7 days, forecast, and linear-regression estimate for the next 3 days</p>
              <div className="h-72">
                <ResponsiveContainer>
                  <ComposedChart data={trend}>
                    <CartesianGrid stroke="currentColor" strokeOpacity={0.1} vertical={false} />
                    <XAxis dataKey="day" tick={tick} stroke="none" />
                    <YAxis tick={tick} stroke="none" domain={["auto", "auto"]} />
                    <Tooltip contentStyle={tip} />
                    <Line type="monotone" dataKey="actual" stroke="#a78bfa" strokeWidth={2.5} dot={false} name="Past" connectNulls />
                    <Line type="monotone" dataKey="forecast" stroke="#38bdf8" strokeWidth={2.5} dot={false} name="Forecast" connectNulls />
                    <Line type="monotone" dataKey="predicted" stroke="#f472b6" strokeWidth={2.5} strokeDasharray="6 6" name="Predicted" connectNulls />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-3 text-sm">Predicted max: {pred.map((p) => `${Math.round(cv(p))}°`).join(" → ")}</p>
            </TiltCard>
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
  );
}