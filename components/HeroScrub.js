"use client";

export default function HeroScrub({ hours, sel, setSel }) {
  const n = hours.length, T = hours.map((h) => h.temp);
  const lo = Math.min(...T), r = Math.max(...T) - lo || 1;
  const y = (v) => 28 - ((v - lo) / r) * 24;
  const pts = T.map((v, i) => `${(i / (n - 1)) * 100},${y(v)}`).join(" ");
  const x = (sel / (n - 1)) * 100, h = hours[sel];
  const wd = new Date(h.t).toLocaleDateString("en", { weekday: "short" });

  return (
    <div className="scrub-wrap relative z-10 mt-5 select-none">
      <div className="flex items-center justify-between text-xs mb-1.5">
        <span className="opacity-75">{sel === 0 ? "Now · drag to preview the next 48 h" : `${wd} ${h.h} · rain ${h.rain ?? 0}%`}</span>
        {sel > 0 && <button type="button" onClick={() => setSel(0)} className="chip !py-0.5 !px-2.5 !text-[11px]">Back to now</button>}
      </div>
      <div className="relative h-10">
        <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible pointer-events-none">
          <polyline points={pts} fill="none" stroke="var(--ac)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" opacity=".85" />
          <line x1={x} x2={x} y1="0" y2="32" stroke="#fff" strokeOpacity=".5" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="absolute size-3.5 rounded-full bg-white border-2 pointer-events-none shadow" style={{ left: `${x}%`, top: `${(y(T[sel]) / 32) * 100}%`, transform: "translate(-50%,-50%)", borderColor: "var(--ac)" }} />
        <input type="range" min={0} max={n - 1} value={sel} onChange={(e) => setSel(+e.target.value)} aria-label="Preview weather hour by hour"
          className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize" style={{ touchAction: "pan-y" }} />
      </div>
      <div className="flex justify-between text-[10px] opacity-50 mt-1"><span>Now</span><span>+12 h</span><span>+24 h</span><span>+36 h</span><span>+48 h</span></div>
    </div>
  );
}