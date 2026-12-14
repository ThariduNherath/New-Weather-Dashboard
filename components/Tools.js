"use client";
import { useEffect, useRef, useState } from "react";
import { LayoutGrid, RotateCcw, Volume2, VolumeX, Zap, RefreshCw } from "lucide-react";
import { useLayout } from "./Layout";
import { Install } from "./PWA";
import NotifyToggle from "./Notify";
import { LangToggle } from "../lib/i18n";

function Sound({ kind, wind }) {
  const [on, setOn] = useState(false);
  const cx = useRef(null), n = useRef({}), kr = useRef(kind);
  kr.current = kind;

  const toggle = () => {
    if (!on) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      cx.current = new AC(); cx.current.resume(); // created inside the click (iOS needs it)
    }
    setOn(!on);
  };

  useEffect(() => {
    if (!on) return;
    const c = cx.current;
    const mk = (brown) => {
      const b = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = b.getChannelData(0); let l = 0;
      for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; }
      return b;
    };
    const fl = (t, f) => { const x = c.createBiquadFilter(); x.type = t; x.frequency.value = f; return x; };
    const g = (v) => { const x = c.createGain(); x.gain.value = v; return x; };
    const loop = (buf, ...fx) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; let p = s; fx.forEach((f) => { p.connect(f); p = f; }); s.start(); return p; };
    const white = mk(false), brown = mk(true);
    const master = g(0); master.connect(c.destination); master.gain.setTargetAtTime(0.8, c.currentTime, 0.6);
    const rain = g(0), wind = g(0), wf = fl("lowpass", 400), lg = g(0), lfo = c.createOscillator();
    loop(white, fl("highpass", 900), fl("lowpass", 7000)).connect(rain); rain.connect(master);
    loop(brown, wf).connect(wind); wind.connect(master);
    lfo.frequency.value = 0.12; lfo.connect(lg); lg.connect(wind.gain); lfo.start();
    n.current = { c, rain, wind, wf, lg };

    let tm;
    const thunder = () => {
      tm = setTimeout(() => {
        if (kr.current === "storm") {
          const s = c.createBufferSource(), e = g(0), t = c.currentTime;
          s.buffer = brown; s.connect(fl("lowpass", 160)).connect(e); e.connect(master);
          e.gain.linearRampToValueAtTime(1.6, t + 0.08); e.gain.exponentialRampToValueAtTime(0.001, t + 3.5);
          s.start(t, Math.random() * 2); s.stop(t + 3.6);
        }
        thunder();
      }, 7000 + Math.random() * 12000);
    };
    thunder();
    const vis = () => (document.hidden ? c.suspend() : c.resume());
    document.addEventListener("visibilitychange", vis);
    return () => { clearTimeout(tm); document.removeEventListener("visibilitychange", vis); c.close(); n.current = {}; };
  }, [on]);

  useEffect(() => {
    const a = n.current;
    if (!on || !a.c) return;
    const t = a.c.currentTime, wl = Math.min(0.5, 0.06 + wind / 70);
    a.rain.gain.setTargetAtTime(kind === "storm" ? 0.45 : kind === "rain" ? 0.3 : 0, t, 0.8);
    a.wind.gain.setTargetAtTime(wl, t, 0.8);
    a.lg.gain.setTargetAtTime(wl * 0.5, t, 0.8);
    a.wf.frequency.setTargetAtTime(250 + wind * 14, t, 0.8);
  }, [on, kind, Math.round(wind)]);

  return (
    <button type="button" onClick={toggle} className={`chip !pr-3 ${on ? "on" : ""}`} aria-pressed={on}>
      {on ? <Volume2 size={14} /> : <VolumeX size={14} />}Ambience
    </button>
  );
}

export default function Tools({ kind, wind, perf, place }) {
  const L = useLayout();
  return (
    <div className="flex flex-wrap items-center gap-2 mb-4">
      <button type="button" onClick={() => L.setEdit(!L.edit)} className={`chip !pr-3 ${L.edit ? "on" : ""}`}><LayoutGrid size={14} />{L.edit ? "Done" : "Customize"}</button>
      {L.edit && <button type="button" onClick={L.reset} className="chip !pr-3"><RotateCcw size={14} />Reset</button>}
      <Sound kind={kind} wind={wind} />
      <LangToggle /><NotifyToggle place={place} />
      <Install />
      <button type="button" onClick={() => perf.setLite(!perf.lite)} className={`chip !pr-3 ${perf.lite ? "on" : ""}`} title="Lite = lower resolution sky, 30 fps">
        <Zap size={14} />{perf.lite ? "Lite visuals" : "Full visuals"}
      </button>
      {L.edit && <p className="w-full text-xs opacity-60">Drag cards to reorder (desktop), or use the arrows. The eye hides or shows a card.</p>}
    </div>
  );
}

export function PullRefresh({ onRefresh, busy }) {
  const [d, setD] = useState(0);
  const st = useRef(null), dist = useRef(0), cb = useRef(onRefresh);
  cb.current = onRefresh;
  useEffect(() => {
    const ts = (e) => { st.current = scrollY <= 0 && document.body.style.overflow !== "hidden" ? e.touches[0].clientY : null; };
    const tm = (e) => {
      if (st.current == null) return;
      const dy = e.touches[0].clientY - st.current;
      dist.current = dy > 0 ? Math.min(90, dy * 0.5) : 0; setD(dist.current);
    };
    const te = () => { if (dist.current >= 60) cb.current(); st.current = null; dist.current = 0; setD(0); };
    addEventListener("touchstart", ts, { passive: true }); addEventListener("touchmove", tm, { passive: true }); addEventListener("touchend", te);
    return () => { removeEventListener("touchstart", ts); removeEventListener("touchmove", tm); removeEventListener("touchend", te); };
  }, []);
  const show = d > 4 || busy;
  return (
    <div className="md:hidden fixed inset-x-0 z-50 flex justify-center pointer-events-none"
      style={{ top: "calc(env(safe-area-inset-top) + 8px)", opacity: show ? 1 : 0, transform: `translateY(${d ? d - 40 : busy ? 8 : -40}px)`, transition: d ? "none" : "all .3s" }}>
      <span className="grid place-items-center size-10 rounded-full nav-pill">
        <RefreshCw size={18} className={`${busy ? "animate-spin" : ""} ${d >= 60 ? "text-sky-400" : ""}`} style={busy ? undefined : { transform: `rotate(${d * 4}deg)` }} />
      </span>
    </div>
  );
}