const cache = globalThis.__wc || (globalThis.__wc = new Map());
const TTL = 5 * 60 * 1000;

async function get(url) {
  const r = await fetch(url, { cache: "no-store" }).catch(() => null);
  if (r?.ok) return { ok: true, data: await r.json() };
  return { ok: false, status: r?.status || 500 };
}

function mock(lat, lon) {
  const now = new Date(Date.now() + Math.round(lon / 15) * 36e5);
  const iso = (d) => d.toISOString();
  const day0 = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const start = day0 - 7 * 864e5;
  const hourly = { time: [], temperature_2m: [], precipitation_probability: [], weather_code: [] };
  for (let i = 0; i < 14 * 24; i++) {
    const hr = i % 24, d = Math.floor(i / 24);
    hourly.time.push(iso(new Date(start + i * 36e5)).slice(0, 13) + ":00");
    hourly.temperature_2m.push(+(27 + 4 * Math.sin(((hr - 9) / 24) * 2 * Math.PI) + Math.sin(d) ).toFixed(1));
    const wet = d % 3 === 0 && hr >= 14 && hr <= 18;
    hourly.precipitation_probability.push(wet ? 70 : 15);
    hourly.weather_code.push(wet ? 80 : 2);
  }
  const daily = { time: [], weather_code: [], temperature_2m_max: [], temperature_2m_min: [], precipitation_sum: [], uv_index_max: [], sunrise: [], sunset: [] };
  for (let d = 0; d < 14; d++) {
    const ds = iso(new Date(start + d * 864e5)).slice(0, 10);
    daily.time.push(ds);
    daily.weather_code.push(d % 3 === 0 ? 80 : 2);
    daily.temperature_2m_max.push(+(30 + Math.sin(d)).toFixed(1));
    daily.temperature_2m_min.push(+(24 + Math.cos(d)).toFixed(1));
    daily.precipitation_sum.push(d % 3 === 0 ? 8.4 : 0.5);
    daily.uv_index_max.push(8);
    daily.sunrise.push(ds + "T06:00");
    daily.sunset.push(ds + "T18:15");
  }
  const hr = now.getUTCHours();
  return {
    demo: true,
    weather: {
      current: {
        time: iso(now).slice(0, 16), temperature_2m: 28, apparent_temperature: 31, relative_humidity_2m: 78,
        precipitation: 0, weather_code: 2, wind_speed_10m: 14, wind_direction_10m: 220, wind_gusts_10m: 24,
        pressure_msl: 1010, is_day: hr >= 6 && hr < 18 ? 1 : 0,
      },
      hourly, daily,
    },
    air: { current: { us_aqi: 42, pm2_5: 9.5 } },
  };
}

export async function GET(req) {
  const sp = new URL(req.url).searchParams;
  const lat = Number(sp.get("lat")), lon = Number(sp.get("lon"));
  if (!isFinite(lat) || !isFinite(lon)) return Response.json({ error: "lat/lon required" }, { status: 400 });

  const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < TTL) return Response.json(hit.d);

  const w = await get(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,is_day` +
    `&hourly=temperature_2m,precipitation_probability,weather_code` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,uv_index_max,sunrise,sunset` +
    `&past_days=7&forecast_days=7&timezone=auto`
  );
  if (!w.ok) return Response.json(hit?.d || mock(lat, lon));

  const a = await get(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi,pm2_5`);
  const d = { weather: w.data, air: a.ok && a.data?.current ? a.data : { current: {} } };
  cache.set(key, { t: Date.now(), d });
  return Response.json(d);
}