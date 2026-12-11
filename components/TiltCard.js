"use client";
import { useRef } from "react";

// subtle tilt + cursor spotlight (mouse only). flat = spotlight only (charts, map, scroll areas)
export default function TiltCard({ children, className = "", flat = false }) {
  const r = useRef(null);
  const move = (e) => {
    if (e.pointerType !== "mouse") return;
    const el = r.current, b = el.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
    el.style.setProperty("--mx", x * 100 + "%");
    el.style.setProperty("--my", y * 100 + "%");
    if (!flat) el.style.transform = `perspective(1000px) rotateY(${(x - 0.5) * 5}deg) rotateX(${-(y - 0.5) * 5}deg) translateY(-2px)`;
  };
  return (
    <div ref={r} onPointerMove={move} onPointerLeave={() => (r.current.style.transform = "")} className={`card ${className}`}>
      {children}
    </div>
  );
}