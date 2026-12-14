const cache = globalThis.__ex || (globalThis.__ex = new Map());
const day = (o) => new Date(Date.now() + o * 864e5).toISOString().slice(0, 10);
const ll = (a, b) => `latitude=${a}&longitude=${b}`;
const avg24 = (a) =>
  Array.from({ length: Math.floor(a.length / 24) }, (_, i) => {
    const s = a.slice(i * 24, i * 24 + 24).filter((v) => v != null);
    return s.length ? +(s.reduce((x, y) => x + y, 0) / s.length).toFixed(1) : null;
  });

const B = {
  hist: {
    ttl: 12 * 36e5,
    url: (a, b) => `https://archive-api.open-meteo.com/v1/archive?${ll(a, b)}&start_date=${day(-368)}&end_date=${day(-362)}&daily=temperature_2m_max,temperature_2m_mean&timezone=auto`,
    map: (j) => ({ t: j.daily.time, max: j.daily.temperature_2m_max, mean: j.daily.temperature_2m_mean }),
  },
  uv: {
    ttl: 36e5,
    url: (a, b) => `https://api.open-meteo.com/v1/forecast?${ll(a, b)}&hourly=uv_index&forecast_days=2&timezone=auto`,
    map: (j) => ({ t: j.hourly.time, uv: j.hourly.uv_index }),
  },
  marine: {
    ttl: 36e5,
    url: (a, b) => `https://marine-api.open-meteo.com/v1/marine?${ll(a, b)}&hourly=wave_height,wave_period,wave_direction,swell_wave_height,swell_wave_period&forecast_days=3&timezone=auto`,
    map: (j) => ({ t: j.hourly.time, wh: j.hourly.wave_height, wp: j.hourly.wave_period, wd: j.hourly.wave_direction, sh: j.hourly.swell_wave_height, sp: j.hourly.swell_wave_period }),
  },
  trend: {
    ttl: 3 * 36e5,
    url: (a, b) => `https://api.open-meteo.com/v1/forecast?${ll(a, b)}&daily=temperature_2m_max,precipitation_sum&hourly=relative_humidity_2m&past_days=14&forecast_days=7&timezone=auto`,
    map: (j) => ({ t: j.daily.time, temp: j.daily.temperature_2m_max, rain: j.daily.precipitation_sum, hum: avg24(j.hourly.relative_humidity_2m) }),
  },
  tide: {
    ttl: 3 * 36e5,
    url: (a, b) => `https://marine-api.open-meteo.com/v1/marine?${ll(a, b)}&hourly=sea_level_height_msl&forecast_days=3&timezone=auto`,
    map: (j) => ({ t: j.hourly.time, h: j.hourly.sea_level_height_msl }),
  },
  air: {
    ttl: 36e5,
    url: (a, b) => `https://air-quality-api.open-meteo.com/v1/air-quality?${ll(a, b)}&hourly=us_aqi,pm10,pm2_5,dust&forecast_days=2&timezone=auto`,
    map: (j) => ({ t: j.hourly.time, aqi: j.hourly.us_aqi, pm10: j.hourly.pm10, pm25: j.hourly.pm2_5, dust: j.hourly.dust }),
  },
  storm: {
    ttl: 36e5,
    url: (a, b) => `https://api.open-meteo.com/v1/forecast?${ll(a, b)}&hourly=cape&forecast_days=2&timezone=auto`,
    map: (j) => ({ t: j.hourly.time, cape: j.hourly.cape }),
  },
  rain: {
    ttl: 24 * 36e5,
    url: (a, b) => `https://archive-api.open-meteo.com/v1/archive?${ll(a, b)}&start_date=${day(-1100)}&end_date=${day(-2)}&daily=precipitation_sum&timezone=auto`,
    map: (j) => {
      const v = j.daily.precipitation_sum, n = v.length;
      const sum = (e, k) => { let s = 0; for (let i = Math.max(0, e - k); i < e; i++) s += v[i] || 0; return s; };
      const win = (k) => ({ cur: Math.round(sum(n, k)), avg: Math.round((sum(n - 365, k) + sum(n - 730, k)) / 2) });
      return { d30: win(30), d90: win(90) };
    },
  },
  farm: {
    ttl: 3 * 36e5,
    url: (a, b) => `https://api.open-meteo.com/v1/forecast?${ll(a, b)}&daily=precipitation_sum,et0_fao_evapotranspiration&hourly=soil_moisture_0_to_7cm&past_days=7&forecast_days=7&timezone=auto`,
    map: (j) => ({
      t: j.daily.time, rain: j.daily.precipitation_sum, et0: j.daily.et0_fao_evapotranspiration,
      sm: avg24(j.hourly.soil_moisture_0_to_7cm).map((v) => (v == null ? null : Math.round(v * 100))),
    }),
  },
};

export async function GET(req) {
  const sp = new URL(req.url).searchParams;
  const kind = sp.get("kind"), lat = Number(sp.get("lat")), lon = Number(sp.get("lon"));
  if (!isFinite(lat) || !isFinite(lon) || !B[kind]) return Response.json({ error: "bad" }, { status: 400 });
  const key = `${kind}:${lat.toFixed(2)},${lon.toFixed(2)}`, hit = cache.get(key);
  if (hit && Date.now() - hit.t < B[kind].ttl) return Response.json(hit.d);
  try {
    const r = await fetch(B[kind].url(lat, lon), { cache: "no-store" });
    if (!r.ok) throw r.status;
    const d = B[kind].map(await r.json());
    cache.set(key, { t: Date.now(), d });
    return Response.json(d);
  } catch (e) {
    return hit ? Response.json(hit.d) : Response.json({ error: "unavailable" }, { status: typeof e === "number" ? e : 502 });
  }
}