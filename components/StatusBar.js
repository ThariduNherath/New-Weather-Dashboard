"use client";
import { RefreshCw, WifiOff, TriangleAlert, FlaskConical, Clock } from "lucide-react";

const ago = (ms) => {
  const m = Math.max(0, Math.floor(ms / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h} h ago` : `${Math.floor(h / 24)} d ago`;
};

export default function StatusBar({ data, err, online, busy, now, onRetry }) {
  const age = now - (data?._t || now);
  const stale = age > 15 * 60000;

  let tone = null, Icon = Clock, text = "";
  if (!online) { tone = "amber"; Icon = WifiOff; text = `You're offline. Showing saved data from ${ago(age)}.`; }
  else if (data?.demo) { tone = "violet"; Icon = FlaskConical; text = "Demo data. The live weather service is rate limited right now."; }
  else if (err) { tone = "red"; Icon = TriangleAlert; text = `Couldn't refresh. Showing data from ${ago(age)}.`; }
  else if (stale) { tone = "amber"; Icon = Clock; text = `Last updated ${ago(age)}.`; }

  const C = {
    amber: "border-amber-400/40 bg-amber-400/10 text-amber-200",
    violet: "border-violet-400/40 bg-violet-400/10 text-violet-200",
    red: "border-red-400/40 bg-red-400/10 text-red-200",
  };

  if (!tone)
    return (
      <div className="flex justify-end mb-3" aria-live="polite">
        <button type="button" onClick={onRetry} title="Refresh" className="chip !py-1.5 !text-xs">
          <span className="relative flex size-2"><span className="absolute inline-flex size-full rounded-full bg-emerald-400 opacity-60 animate-ping" /><span className="relative inline-flex size-2 rounded-full bg-emerald-400" /></span>
          Live · updated {ago(age)}
          <RefreshCw size={12} className={busy ? "animate-spin" : "opacity-60"} />
        </button>
      </div>
    );

  return (
    <div role="status" aria-live="polite" className={`flex items-center gap-3 rounded-2xl border px-4 py-3 mb-4 text-sm backdrop-blur-md ${C[tone]}`}>
      <Icon size={18} className="shrink-0" />
      <p className="flex-1 min-w-0">{text}</p>
      {online && (
        <button type="button" onClick={onRetry} disabled={busy} className="flex items-center gap-1.5 shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium bg-white/10 hover:bg-white/20 transition">
          <RefreshCw size={13} className={busy ? "animate-spin" : ""} />{busy ? "Retrying" : "Retry"}
        </button>
      )}
    </div>
  );
}