"use client";
import { RefreshCw, WifiOff, TriangleAlert, Loader2 } from "lucide-react";

const S = ({ className = "" }) => <div className={`skel ${className}`} />;
const C = ({ className = "", children }) => <div className={`card min-w-0 ${className}`}>{children}</div>;

export function ErrorScreen({ offline, busy, onRetry }) {
  const I = offline ? WifiOff : TriangleAlert;
  return (
    <div className="app theme-dark grid place-items-center p-6">
      <div className="card max-w-sm w-full text-center !p-8">
        <span className="grid place-items-center size-14 rounded-2xl mx-auto mb-4 bg-amber-500/15 text-amber-400"><I size={26} /></span>
        <h2 className="text-lg font-semibold">{offline ? "You're offline" : "Couldn't load weather"}</h2>
        <p className="text-sm opacity-60 mt-1 mb-5">{offline ? "Check your connection and try again." : "The weather service is busy or rate limited. Try again in a minute."}</p>
        <button type="button" onClick={onRetry} disabled={busy} className="card pill inline-flex items-center gap-2 !px-5 !py-2.5">
          {busy ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />}Retry
        </button>
      </div>
    </div>
  );
}

export default function DashboardSkeleton() {
  return (
    <div className="app theme-dark" aria-busy="true" aria-label="Loading weather">
      <div className="max-w-7xl mx-auto px-4 md:px-8 pt-3"><S className="h-14 !rounded-2xl" /></div>
      <main className="p-4 md:p-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-4 md:gap-5">
          <C className="md:col-span-6 lg:col-span-5 min-h-[380px] flex flex-col">
            <S className="h-4 w-32" />
            <S className="h-24 w-48 mt-8" />
            <S className="h-6 w-40 mt-5" />
            <S className="h-4 w-56 mt-3" />
            <S className="h-10 w-64 mt-auto !rounded-xl" />
          </C>
          <div className="md:col-span-6 lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4 md:gap-5">
            {Array.from({ length: 6 }, (_, i) => (
              <C key={i}><S className="h-3 w-20" /><S className="h-9 w-24 mt-4" /></C>
            ))}
          </div>
          <C className="md:col-span-6 lg:col-span-12">
            <S className="h-3 w-32 mb-4" />
            <div className="flex gap-3 overflow-hidden">
              {Array.from({ length: 12 }, (_, i) => <S key={i} className="h-28 w-[4.5rem] shrink-0 !rounded-2xl" />)}
            </div>
          </C>
          <C className="md:col-span-6 lg:col-span-8"><S className="h-3 w-40 mb-4" /><S className="h-64 w-full" /></C>
          <C className="md:col-span-6 lg:col-span-4 flex flex-col items-center">
            <S className="h-3 w-28 self-start mb-4" /><S className="size-36 !rounded-full" /><S className="h-4 w-20 mt-4" />
          </C>
          {Array.from({ length: 3 }, (_, i) => (
            <C key={i} className="md:col-span-2 lg:col-span-4">
              <S className="h-3 w-24 mb-4" /><S className="h-40 w-full" />
            </C>
          ))}
        </div>
      </main>
    </div>
  );
}