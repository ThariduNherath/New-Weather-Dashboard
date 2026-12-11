"use client";
import { useEffect, useRef } from "react";

export default function Background({ kind, light }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current, x = c.getContext("2d");
    let W, H, raf, flash = 0;
    const size = () => { W = c.width = innerWidth; H = c.height = innerHeight; };
    size(); addEventListener("resize", size);
    const mode = kind === "rain" || kind === "storm" ? "rain" : kind === "snow" ? "snow" : !light && kind === "clear" ? "stars" : "none";
    const n = mode === "rain" ? 160 : mode === "snow" ? 110 : mode === "stars" ? 120 : 0;
    const P = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, v: Math.random() + 0.6, r: Math.random() * 1.8 + 0.5, t: Math.random() * 6 }));
    const loop = () => {
      x.clearRect(0, 0, W, H);
      P.forEach((p) => {
        if (mode === "rain") {
          p.y += p.v * 16; p.x -= 2;
          if (p.y > H) { p.y = -20; p.x = Math.random() * W + 40; }
          x.strokeStyle = light ? "rgba(60,100,170,.35)" : "rgba(170,200,255,.35)"; x.lineWidth = 1;
          x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x + 2, p.y - 14 * p.v); x.stroke();
        } else if (mode === "snow") {
          p.t += 0.02; p.y += p.v * 1.2; p.x += Math.sin(p.t) * 0.6;
          if (p.y > H) { p.y = -10; p.x = Math.random() * W; }
          x.fillStyle = light ? "rgba(120,160,220,.8)" : "rgba(240,248,255,.8)";
          x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill();
        } else if (mode === "stars") {
          p.t += 0.02;
          x.fillStyle = `rgba(255,255,255,${0.2 + 0.5 * Math.abs(Math.sin(p.t))})`;
          x.beginPath(); x.arc(p.x, p.y, p.r * 0.5, 0, 7); x.fill();
        }
      });
      if (kind === "storm") {
        if (Math.random() < 0.004) flash = 1;
        if (flash > 0.02) { x.fillStyle = `rgba(255,255,255,${flash * 0.18})`; x.fillRect(0, 0, W, H); flash *= 0.9; }
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", size); };
  }, [kind, light]);
  return <canvas ref={ref} className="fixed inset-0 pointer-events-none" style={{ zIndex: 0 }} />;
}