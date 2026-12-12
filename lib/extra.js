import { useEffect, useRef, useState } from "react";

// lazy fetch: only starts when the card is near the viewport
export function useExtra(kind, lat, lon) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  const [s, setS] = useState({ data: null, err: false });

  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: "300px" });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);

  useEffect(() => {
    if (!seen || lat == null) return;
    let off = false;
    setS({ data: null, err: false });
    fetch(`/api/extra?kind=${kind}&lat=${lat}&lon=${lon}`)
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw 0; if (!off) setS({ data: j, err: false }); })
      .catch(() => !off && setS({ data: null, err: true }));
    return () => { off = true; };
  }, [seen, kind, lat, lon]);

  return { ref, ...s };
}

// damped-trend Holt smoothing with an 80% band from the model's own errors
export function holt(y, ahead = 3, lo = -Infinity, hi = Infinity) {
  const a = 0.5, b = 0.25, phi = 0.88, cl = (v) => Math.min(hi, Math.max(lo, v));
  let l = y[0], t = y[1] - y[0], sse = 0;
  for (let i = 1; i < y.length; i++) {
    const f = l + phi * t, ln = a * y[i] + (1 - a) * f;
    t = b * (ln - l) + (1 - b) * phi * t; l = ln; sse += (y[i] - f) ** 2;
  }
  const sd = Math.max(0.3, Math.sqrt(sse / (y.length - 1)));
  let damp = 0;
  const p = Array.from({ length: ahead }, (_, h) => {
    damp += phi ** (h + 1);
    const v = l + damp * t, w = 1.28 * sd * Math.sqrt(h + 1);
    return { v: cl(v), lo: cl(v - w), hi: cl(v + w) };
  });
  return { p, sd };
}

export const movAvg = (y, k = 3) =>
  y.map((_, i) => { const s = y.slice(Math.max(0, i - k + 1), i + 1); return s.reduce((a, v) => a + v, 0) / s.length; });