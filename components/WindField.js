"use client";
import { useEffect, useRef } from "react";

const NX = 7, NY = 6;

export default function WindField({ lat, lon, light }) {
  const ref = useRef(null);
  const grid = useRef(null);

  useEffect(() => {
    const la = [], lo = [];
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        la.push(Math.max(-85, Math.min(85, lat + 8 - (16 * j) / (NY - 1))).toFixed(2));
        lo.push((lon - 14 + (28 * i) / (NX - 1)).toFixed(2));
      }
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=wind_speed_10m,wind_direction_10m`)
      .then((r) => r.json())
      .then((a) => {
        const arr = Array.isArray(a) ? a : [a];
        grid.current = arr.map((p) => {
          const s = p.current.wind_speed_10m, r = (p.current.wind_direction_10m * Math.PI) / 180;
          return [-s * Math.sin(r), -s * Math.cos(r)];
        });
      })
      .catch(() => {});
  }, [Math.round(lat), Math.round(lon)]);

  useEffect(() => {
    const c = ref.current, x = c.getContext("2d");
    let W, H, raf, P = [];
    const spawn = (p = {}) => { p.x = Math.random() * W; p.y = Math.random() * H; p.a = 0; p.m = 60 + Math.random() * 120; return p; };
    const init = () => {
      W = c.width = innerWidth; H = c.height = innerHeight;
      P = Array.from({ length: Math.min(1600, Math.floor((W * H) / 1400)) }, () => spawn());
    };
    init(); addEventListener("resize", init);

    const sample = (px, py) => {
      const g = grid.current;
      if (!g) { const t = Date.now() / 6000; return [Math.sin(py / 140 + t) * 12 + 6, Math.cos(px / 170 - t) * 9]; }
      const gx = Math.min(NX - 1.001, (px / W) * (NX - 1)), gy = Math.min(NY - 1.001, (py / H) * (NY - 1));
      const i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j;
      const at = (a, b) => g[b * NX + a];
      const out = [0, 0];
      for (let k = 0; k < 2; k++)
        out[k] = at(i, j)[k] * (1 - fx) * (1 - fy) + at(i + 1, j)[k] * fx * (1 - fy) + at(i, j + 1)[k] * (1 - fx) * fy + at(i + 1, j + 1)[k] * fx * fy;
      return out;
    };

    const loop = () => {
      x.globalCompositeOperation = "destination-out";
      x.fillStyle = "rgba(0,0,0,.07)"; x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = "source-over";
      x.lineWidth = 1.3;
      for (const p of P) {
        const [u, v] = sample(p.x, p.y), sp = Math.hypot(u, v) || 1;
        const k = 0.6 + sp * 0.07, nx = p.x + (u / sp) * k, ny = p.y - (v / sp) * k;
        const hue = 195 + Math.min(sp, 40) * 3;
        x.strokeStyle = `hsla(${hue},90%,${light ? 38 : 65}%,${Math.min(1, p.a / 20)})`;
        x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(nx, ny); x.stroke();
        p.x = nx; p.y = ny; p.a++;
        if (p.a > p.m || nx < 0 || nx > W || ny < 0 || ny > H) spawn(p);
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", init); };
  }, [light]);

  return <canvas ref={ref} className="fixed inset-0 pointer-events-none" style={{ zIndex: 0, opacity: light ? 0.55 : 0.75 }} />;
}