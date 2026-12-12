const cl = (v) => Math.max(0, Math.min(100, Math.round(v)));
const band = (v, a, b, w) => (v < a ? 100 - (a - v) * w : v > b ? 100 - (v - b) * w : 100);
const D = 864e5;

export const ACTS = [["run", "Running"], ["cycle", "Cycling"], ["beach", "Beach"], ["laundry", "Laundry"], ["photo", "Photography"]];

export const grade = (s) =>
  s >= 80 ? { l: "Excellent", c: "#22c55e" } : s >= 60 ? { l: "Good", c: "#84cc16" } : s >= 40 ? { l: "Fair", c: "#f59e0b" } : { l: "Poor", c: "#ef4444" };

function score(x, { c, aqi, sr, ss, uvMax }) {
  const t = new Date(x.t).getTime(), len = ss - sr;
  const tod = (((t - sr) % D) + D) % D, day = tod <= len, f = day ? tod / len : 0;
  const near = (e) => Math.abs((((t - e) % D) + D + D / 2) % D - D / 2) / 6e4; // minutes to sunrise/sunset
  const golden = Math.min(near(sr), near(ss));
  const rain = x.rain || 0, code = x.code, temp = x.temp, storm = code >= 95;
  const wet = rain * 0.9 + (code >= 51 ? 15 : 0);
  const wind = c.wind_speed_10m, hum = c.relative_humidity_2m;
  const uv = day ? uvMax * Math.sin(Math.PI * f) * (code >= 3 ? 0.6 : 1) : 0;
  const aq = Math.max(0, aqi - 100) * 0.4;

  let photo = 45 + 50 * Math.exp(-((golden / 50) ** 2)) + (code >= 1 && code <= 3 ? 10 : 0);
  if (!day && golden > 90) photo = code <= 1 ? 40 : 15;

  return {
    run: storm ? 0 : cl(band(temp, 16, 26, 4) - wet - aq - Math.max(0, wind - 30) * 1.5 - Math.max(0, hum - 75) * 0.8 - (day ? 0 : 20) - Math.max(0, uv - 7) * 4),
    cycle: storm ? 0 : cl(band(temp, 15, 28, 4) - wet - aq - Math.max(0, wind - 18) * 2.2 - (day ? 0 : 30)),
    beach: !day || storm ? 0 : cl(band(temp, 27, 34, 6) - wet * 1.2 - Math.max(0, wind - 28) * 2 - Math.max(0, uv - 10) * 5),
    laundry: storm ? 0 : cl((100 - Math.max(0, hum - 45) * 1.6 - wet * 1.3 + Math.min(15, wind / 2) + (temp >= 24 ? 5 : 0)) * (day ? 1 : 0.35)),
    photo: storm ? 0 : cl(photo - wet * 0.8),
  };
}

// h = hourly list [{t,h,temp,rain,code}], sr/ss = sunrise/sunset in ms
export function activityScores({ h, c, d, aqi, sr, ss }) {
  const hrs = h.slice(0, 24), ctx = { c, aqi, sr, ss, uvMax: d.uv_index_max[7] };
  const rows = hrs.map((x) => score(x, ctx));
  return ACTS.map(([id, name]) => {
    const s = rows.map((r) => r[id]);
    let bi = 0, bv = -1;
    for (let i = 0; i < s.length - 1; i++) { const v = (s[i] + s[i + 1]) / 2; if (v > bv) { bv = v; bi = i; } }
    const to = String((parseInt(hrs[bi + 1].h) + 1) % 24).padStart(2, "0") + ":00";
    return { id, name, now: s[0], best: cl(bv), start: bi, from: hrs[bi].h, to };
  });
}