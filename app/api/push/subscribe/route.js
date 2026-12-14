import { createHash } from "crypto";
import { redis } from "../../../../lib/redis";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const id = (e) => createHash("sha1").update(e).digest("hex");

export async function POST(req) {
  const { sub, place, lang } = await req.json().catch(() => ({}));
  if (!sub?.endpoint || !sub?.keys || !isFinite(place?.latitude) || !isFinite(place?.longitude)) return Response.json({ error: "bad" }, { status: 400 });
  const k = id(sub.endpoint);
  try {
    const old = await redis("HGET", "subs", k).then((v) => (v ? JSON.parse(v) : {})).catch(() => ({}));
    await redis("HSET", "subs", k, JSON.stringify({ sub, lat: +place.latitude, lon: +place.longitude, name: String(place.name || "").slice(0, 60), lang: lang === "si" ? "si" : "en", last: old.last || 0 }));
    return Response.json({ ok: true });
  } catch { return Response.json({ error: "storage" }, { status: 500 }); }
}

export async function DELETE(req) {
  const { endpoint } = await req.json().catch(() => ({}));
  if (endpoint) await redis("HDEL", "subs", id(endpoint)).catch(() => {});
  return Response.json({ ok: true });
}