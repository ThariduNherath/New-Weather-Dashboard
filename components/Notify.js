"use client";
import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { useT } from "../lib/i18n";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const b64 = (s) => { const r = atob((s + "=".repeat((4 - (s.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(r, (c) => c.charCodeAt(0)); };

async function pushSub(create) {
  try {
    const r = await navigator.serviceWorker?.getRegistration();
    if (!r?.pushManager || !KEY) return null;
    let s = await r.pushManager.getSubscription();
    if (!s && create) s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(KEY) });
    return s;
  } catch { return null; }
}
const save = (s, place, lang) =>
  fetch("/api/push/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sub: s.toJSON(), place, lang }) }).catch(() => {});

async function show(title, body, tag) {
  const o = { body, tag, icon: "/icons/192", badge: "/icons/192" };
  try { const r = await navigator.serviceWorker?.getRegistration(); if (r) return r.showNotification(title, o); } catch {}
  try { new Notification(title, o); } catch {}
}

export default function NotifyToggle({ place }) {
  const { t, lang } = useT();
  const [on, setOn] = useState(false);
  const [mode, setMode] = useState("local"); // push = server, local = only while the app is open
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    if (typeof Notification === "undefined") return;
    setDenied(Notification.permission === "denied");
    const o = localStorage.getItem("w3d-push") === "1" && Notification.permission === "granted";
    setOn(o);
    if (o) pushSub(false).then((s) => s && setMode("push"));
  }, []);

  const toggle = async () => {
    if (typeof Notification === "undefined") return alert("Notifications are not supported in this browser.");
    if (on) {
      const s = await pushSub(false);
      if (s) { fetch("/api/push/subscribe", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: s.endpoint }) }).catch(() => {}); s.unsubscribe().catch(() => {}); }
      setOn(false); localStorage.setItem("w3d-push", "0"); return;
    }
    const p = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (p !== "granted") return setDenied(true);
    const s = await pushSub(true);
    setMode(s ? "push" : "local"); setOn(true); localStorage.setItem("w3d-push", "1");
    show("Weather Pro", t("Rain alerts are on") + (s ? "" : " (app open only)"), "test");
  };

  // keep the server's copy of your location current
  useEffect(() => {
    if (!on || mode !== "push" || !place) return;
    pushSub(false).then((s) => s && save(s, place, lang));
  }, [on, mode, place?.latitude, place?.longitude, lang]);

  // fallback while the app is open (dev / no VAPID / unsupported)
  useEffect(() => {
    if (!on || mode !== "local" || !place) return;
    let off = false;
    const check = async () => {
      try {
        const j = await fetch(`/api/nowcast?lat=${place.latitude}&lon=${place.longitude}`).then((r) => r.json());
        if (off || !j.t) return;
        const now = Date.now(), b = j.t.map((x, i) => ({ t: new Date(x).getTime(), v: j.v[i] || 0 })).filter((x) => x.t + 9e5 > now);
        if (!b.length || b[0].v >= 0.1) return;
        const k = b.findIndex((x) => x.v >= 0.1);
        if (k < 0) return;
        const mins = Math.max(5, Math.round((b[k].t - now) / 3e5) * 5);
        if (mins > 30) return;
        const key = `w3d-n:${(+place.latitude).toFixed(1)},${(+place.longitude).toFixed(1)}`;
        if (now - (+localStorage.getItem(key) || 0) < 2 * 36e5) return;
        localStorage.setItem(key, String(now));
        show(`${t("Rain soon")} · ${place.name}`, `${t("Rain expected in about")} ${mins} ${t("min")}`, "rain");
      } catch {}
    };
    check();
    const id = setInterval(check, 5 * 6e4);
    return () => { off = true; clearInterval(id); };
  }, [on, mode, place?.latitude, place?.longitude]);

  return (
    <button type="button" onClick={toggle} disabled={denied} aria-pressed={on} className={`chip !pr-3 ${on ? "on" : ""}`} title={denied ? "Notifications are blocked in browser settings" : mode === "push" ? "Server push: works when the app is closed" : ""}>
      {on ? <Bell size={14} /> : <BellOff size={14} />}{t("Rain alerts")}{on && mode === "push" && <span className="text-[9px] opacity-70">· bg</span>}
    </button>
  );
}