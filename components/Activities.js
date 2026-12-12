"use client";
import { Footprints, Bike, Umbrella, Shirt, Camera, Activity } from "lucide-react";
import { activityScores, grade } from "../lib/activity";

const IC = { run: Footprints, cycle: Bike, beach: Umbrella, laundry: Shirt, photo: Camera };

export default function Activities(p) {
  const rows = activityScores(p);
  return (
    <div>
      <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest opacity-70 mb-4"><Activity size={15} />Activity score</h2>
      <div className="space-y-3">
        {rows.map((r) => {
          const I = IC[r.id], g = grade(r.now);
          return (
            <div key={r.id} className="tile p-3">
              <div className="flex items-center gap-3">
                <span className="grid place-items-center size-9 rounded-xl shrink-0" style={{ background: g.c + "26", color: g.c }}><I size={18} /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{r.name}</p>
                  <p className="text-xs opacity-60 truncate">{r.start === 0 ? "Best right now" : `Best ${r.from}–${r.to}`} · {r.best}/100</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-light leading-none tabular-nums">{r.now}</p>
                  <p className="text-[11px] mt-1" style={{ color: g.c }}>{g.l}</p>
                </div>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 mt-3 overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700" style={{ width: r.now + "%", background: g.c }} />
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-[11px] opacity-50 mt-3">Next 24 h: temperature, rain, wind, humidity, UV, air quality and daylight.</p>
    </div>
  );
}