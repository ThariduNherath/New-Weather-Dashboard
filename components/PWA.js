"use client";
import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";

export default function PWA() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister()));
      caches.keys().then((ks) => ks.forEach((k) => caches.delete(k)));
      return;
    }
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  }, []);
  return null;
}

export function Install() {
  const [ev, setEv] = useState(null);
  const [ios, setIos] = useState(false);
  const [done, setDone] = useState(false);
  const [tip, setTip] = useState(false);

  useEffect(() => {
    if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) { setDone(true); return; }
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const bip = (e) => { e.preventDefault(); setEv(e); };
    const ins = () => { setDone(true); setEv(null); };
    addEventListener("beforeinstallprompt", bip); addEventListener("appinstalled", ins);
    return () => { removeEventListener("beforeinstallprompt", bip); removeEventListener("appinstalled", ins); };
  }, []);

  if (done || (!ev && !ios)) return null;
  const click = async () => { if (ev) { ev.prompt(); await ev.userChoice; setEv(null); } else setTip(true); };

  return (
    <>
      <button type="button" onClick={click} className="chip !pr-3"><Download size={14} />Install app</button>
      {tip && (
        <div className="fixed inset-0 z-[60] grid place-items-end md:place-items-center bg-black/60 p-4" onClick={() => setTip(false)}>
          <div onClick={(e) => e.stopPropagation()} className="sheet rounded-3xl p-5 max-w-sm w-full safe-b">
            <div className="flex items-center justify-between mb-2">
              <p className="font-semibold">Install on iPhone</p>
              <button type="button" onClick={() => setTip(false)} aria-label="Close"><X size={18} /></button>
            </div>
            <p className="text-sm opacity-70">Tap <Share size={14} className="inline mx-0.5" /> Share in Safari, then choose <b>Add to Home Screen</b>.</p>
          </div>
        </div>
      )}
    </>
  );
}