"use client";
import { Sunrise, Sunset } from "lucide-react";

const D = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

export function WindCompass({ dir, speed, gust, unit }) {
  return (
    <div className="text-center">
      <svg viewBox="0 0 200 200" className="w-44 mx-auto">
        <circle cx="100" cy="100" r="88" fill="none" stroke="currentColor" strokeOpacity=".2" />
        {Array.from({ length: 36 }, (_, i) => (
          <line key={i} x1="100" y1="12" x2="100" y2={i % 9 === 0 ? 26 : 19} stroke="currentColor" strokeOpacity={i % 9 === 0 ? 0.7 : 0.3} transform={`rotate(${i * 10} 100 100)`} />
        ))}
        {[["N", 100, 50], ["E", 156, 105], ["S", 100, 164], ["W", 44, 105]].map(([t, x, y]) => (
          <text key={t} x={x} y={y} textAnchor="middle" fontSize="13" fill="currentColor" opacity=".6">{t}</text>
        ))}
        <g style={{ transform: `rotate(${dir + 180}deg)`, transformOrigin: "100px 100px", transition: "transform 1.2s cubic-bezier(.2,.7,.2,1)" }}>
          <polygon points="100,58 108,112 100,104 92,112" fill="#38bdf8" />
        </g>
        <circle cx="100" cy="100" r="5" fill="currentColor" />
      </svg>
      <p className="text-3xl font-light">{Math.round(speed)} <span className="text-sm opacity-60">{unit}</span></p>
      <p className="text-xs opacity-60 mt-1">Gusts {Math.round(gust)} {unit} · from {D[Math.round(dir / 45) % 8]}</p>
    </div>
  );
}

export function SunArc({ f, sr, ss }) {
  const k = Math.min(1, Math.max(0, f)), a = Math.PI * (1 - k);
  const x = 100 + 80 * Math.cos(a), y = 100 - 80 * Math.sin(a), night = f < 0 || f > 1;
  const arc = "M20 100 A80 80 0 0 1 180 100";
  return (
    <div className="text-center">
      <svg viewBox="0 0 200 115" className="w-full max-w-xs mx-auto">
        <path d={arc} fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="2" strokeDasharray="3 6" />
        <path d={arc} fill="none" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" pathLength="1" strokeDasharray={`${k} 1`} />
        <line x1="10" y1="100" x2="190" y2="100" stroke="currentColor" strokeOpacity=".25" />
        <circle cx={x} cy={y} r="13" fill={night ? "#94a3b8" : "#fbbf24"} opacity=".25" />
        <circle cx={x} cy={y} r="7" fill={night ? "#94a3b8" : "#fbbf24"} />
      </svg>
      <p className="flex justify-center gap-5 text-sm mt-1">
        <span className="flex items-center gap-1.5"><Sunrise size={16} />{sr}</span>
        <span className="flex items-center gap-1.5"><Sunset size={16} />{ss}</span>
      </p>
      <p className="text-xs opacity-60 mt-1">{night ? "Night time" : `${Math.round(k * 100)}% of daylight passed`}</p>
    </div>
  );
}