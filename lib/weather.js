import { useState, useEffect } from "react";

export async function searchCity(name) {
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=5`);
  return (await r.json()).results || [];
}

const mem = new Map();
const TTL = 5 * 60 * 1000;
const ckey = (lat, lon) => `w3d-c:${(+lat).toFixed(2)},${(+lon).toFixed(2)}`;

export async function getWeather(lat, lon, force = false) {
  const k = ckey(lat, lon);
  const now = Date.now();
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(k)); } catch {}

  if (!force) {
    const hit = mem.get(k);
    if (hit?.p) return hit.p;
    if (hit && now - hit.t < TTL) return hit.d;
    if (saved && now - saved.t < TTL) { mem.set(k, { t: saved.t, d: saved.d }); return saved.d; }
  }

  const p = fetch(`/api/weather?lat=${lat}&lon=${lon}`)
    .then(async (r) => {
      const j = await r.json();
      if (!r.ok || !j.weather?.current) throw new Error(j.error || "Weather API error");
      j._t = Date.now();
      if (j.demo) mem.delete(k);
      else {
        mem.set(k, { t: j._t, d: j });
        try { localStorage.setItem(k, JSON.stringify({ t: j._t, d: j })); } catch {}
      }
      return j;
    })
    .catch((e) => {
      mem.delete(k);
      if (saved?.d) return { ...saved.d, _t: saved.d._t || saved.t, _stale: true };
      throw e;
    });
  mem.set(k, { t: now, p });
  return p;
}

export function predict(values, ahead = 3) {
  const n = values.length, xs = values.map((_, i) => i);
  const mx = xs.reduce((a, b) => a + b) / n, my = values.reduce((a, b) => a + b) / n;
  let num = 0, den = 0;
  xs.forEach((x, i) => { num += (x - mx) * (values[i] - my); den += (x - mx) ** 2; });
  const s = num / den, b = my - s * mx;
  return Array.from({ length: ahead }, (_, i) => +(s * (n + i) + b).toFixed(1));
}

export function wmo(code) {
  if (code === 0) return ["☀️", "Clear"];
  if (code <= 3) return ["⛅", "Partly cloudy"];
  if (code <= 48) return ["🌫️", "Fog"];
  if (code <= 57) return ["🌦️", "Drizzle"];
  if (code <= 67) return ["🌧️", "Rain"];
  if (code <= 77) return ["❄️", "Snow"];
  if (code <= 82) return ["🌧️", "Showers"];
  return ["⛈️", "Thunderstorm"];
}

export function kind(code) {
  if (code <= 1) return "clear";
  if (code <= 48) return "cloud";
  if (code >= 95) return "storm";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  return "rain";
}

export function aqiLabel(v) {
  if (v == null) return ["N/A", "#999"];
  if (v <= 50) return ["Good", "#22c55e"];
  if (v <= 100) return ["Moderate", "#eab308"];
  if (v <= 150) return ["Sensitive", "#f97316"];
  return ["Unhealthy", "#ef4444"];
}

export function moon(date = new Date()) {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const p = (((jd - 2451550.1) / 29.530588853) % 1 + 1) % 1;
  const names = [["🌑", "New Moon"], ["🌒", "Waxing Crescent"], ["🌓", "First Quarter"], ["🌔", "Waxing Gibbous"], ["🌕", "Full Moon"], ["🌖", "Waning Gibbous"], ["🌗", "Last Quarter"], ["🌘", "Waning Crescent"]];
  const [icon, name] = names[Math.round(p * 8) % 8];
  return { icon, name, lit: Math.round(((1 - Math.cos(2 * Math.PI * p)) / 2) * 100) };
}

export function alertsFor(c, d, h, aqi) {
  const a = [], R = "#ef4444", O = "#f97316";
  if (h.slice(0, 24).some((x) => x.code >= 95)) a.push({ icon: "⛈️", text: "Thunderstorm expected in next 24h", color: R });
  if (c.wind_gusts_10m >= 50) a.push({ icon: "💨", text: "Strong wind gusts", color: O });
  if (d.precipitation_sum[7] >= 50) a.push({ icon: "🌊", text: `Heavy rain ${d.precipitation_sum[7]} mm, flood risk`, color: R });
  if (d.uv_index_max[7] >= 8) a.push({ icon: "🔆", text: `Very high UV (${d.uv_index_max[7]})`, color: O });
  if (c.apparent_temperature >= 38) a.push({ icon: "🥵", text: "Extreme heat warning", color: R });
  if (c.apparent_temperature <= 0) a.push({ icon: "🥶", text: "Freezing temperature", color: O });
  if (aqi > 150) a.push({ icon: "😷", text: "Unhealthy air quality", color: R });
  return a;
}

export function useLocal(key, init) {
  const [v, setV] = useState(init);
  useEffect(() => {
    try {
      const s = localStorage.getItem(key);
      if (s) {
        const p = JSON.parse(s);
        if (key !== "w3d-place" || (p && typeof p.latitude === "number" && typeof p.longitude === "number")) setV(p);
      }
    } catch {}
  }, [key]);
  const set = (nv) => { setV(nv); try { localStorage.setItem(key, JSON.stringify(nv)); } catch {} };
  return [v, set];
}