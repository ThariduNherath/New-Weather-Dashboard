import { setVapidDetails, sendNotification } from "web-push";
import { redis } from "../../../../lib/redis";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const MSG = {
  en: (n, m) => [`Rain soon · ${n}`, `Rain expected in about ${m} min`],
  si: (n, m) => [`ටික වේලාවකින් වැසි · ${n}`, `වැසි පැමිණීමට ආසන්න වශයෙන් මිනිත්තු ${m}ක්`],
};

export async function GET(req) {
  const S = process.env.CRON_SECRET;
  const key = new URL(req.url).searchParams.get("key");
  if (!S || (req.headers.get("authorization") !== `Bearer ${S}` && key !== S)) return new Response("unauthorized", { status: 401 });

  setVapidDetails(process.env.VAPID_SUBJECT || "mailto:admin@example.com", process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
  const flat = (await redis("HGETALL", "subs")) || [];
  const cache = new Map();
  const bars = (lat, lon) => {
    const k = `${lat.toFixed(1)},${lon.toFixed(1)}`;
    if (!cache.has(k))
      cache.set(k, fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&minutely_15=precipitation&past_minutely_15=2&forecast_minutely_15=8&timeformat=unixtime`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null)).then((j) => j?.minutely_15 ? j.minutely_15.time.map((t, i) => ({ t: t * 1000, v: j.minutely_15.precipitation[i] || 0 })) : null).catch(() => null));
    return cache.get(k);
  };

  let sent = 0, removed = 0;
  const now = Date.now();
  for (let i = 0; i < flat.length; i += 2) {
    const id = flat[i], u = JSON.parse(flat[i + 1]);
    if (now - (u.last || 0) < 2 * 36e5) continue;
    const b = (await bars(u.lat, u.lon))?.filter((x) => x.t + 9e5 > now);
    if (!b?.length || b[0].v >= 0.1) continue;
    const j = b.findIndex((x) => x.v >= 0.1);
    if (j < 0) continue;
    const mins = Math.max(5, Math.round((b[j].t - now) / 3e5) * 5);
    if (mins > 30) continue;
    const [title, body] = (MSG[u.lang] || MSG.en)(u.name, mins);
    try {
      await sendNotification(u.sub, JSON.stringify({ title, body, tag: "rain", url: "/" }), { TTL: 1800 });
      await redis("HSET", "subs", id, JSON.stringify({ ...u, last: now }));
      sent++;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) { await redis("HDEL", "subs", id).catch(() => {}); removed++; }
    }
  }
  return Response.json({ subs: flat.length / 2, sent, removed });
}