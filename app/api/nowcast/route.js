export const dynamic = "force-dynamic";
const cache = globalThis.__nc || (globalThis.__nc = new Map());

export async function GET(req) {
  const sp = new URL(req.url).searchParams, lat = Number(sp.get("lat")), lon = Number(sp.get("lon"));
  if (!isFinite(lat) || !isFinite(lon)) return Response.json({ error: "bad" }, { status: 400 });
  const k = `${lat.toFixed(1)},${lon.toFixed(1)}`, hit = cache.get(k);
  if (hit && Date.now() - hit.t < 3e5) return Response.json(hit.d);

  const r = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&minutely_15=precipitation&past_minutely_15=2&forecast_minutely_15=16&timezone=auto`,
    { cache: "no-store" }
  ).catch(() => null);
  if (!r?.ok) return hit ? Response.json(hit.d) : Response.json({ error: "unavailable" }, { status: r?.status || 502 });
  const j = await r.json();
  if (!j.minutely_15?.time) return Response.json({ error: "nodata" }, { status: 502 });
  const d = { t: j.minutely_15.time, v: j.minutely_15.precipitation };
  cache.set(k, { t: Date.now(), d });
  return Response.json(d);
}