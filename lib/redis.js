const U = process.env.UPSTASH_REDIS_REST_URL, T = process.env.UPSTASH_REDIS_REST_TOKEN;
export async function redis(...cmd) {
  if (!U) throw new Error("Redis not configured");
  const r = await fetch(U, { method: "POST", headers: { Authorization: `Bearer ${T}` }, body: JSON.stringify(cmd), cache: "no-store" });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}