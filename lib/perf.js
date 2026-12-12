import { useEffect, useState } from "react";

export function usePerf() {
  const [p, setP] = useState({ reduced: false, lite: false });
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    let saved = null; try { saved = localStorage.getItem("w3d-lite"); } catch {}
    const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 || navigator.connection?.saveData;
    const set = () => setP({ reduced: mq.matches, lite: saved ? saved === "1" : !!weak });
    set(); mq.addEventListener("change", set);
    let raf, timer, n = 0, t0 = 0;
    const probe = (t) => {
      if (!t0) t0 = t; n++;
      if (t - t0 < 2500) return (raf = requestAnimationFrame(probe));
      const lite = (n * 1000) / (t - t0) < 40;
      try { localStorage.setItem("w3d-lite", lite ? "1" : "0"); } catch {}
      setP((x) => ({ ...x, lite }));
    };
    if (!saved) timer = setTimeout(() => (raf = requestAnimationFrame(probe)), 4000); // after startup compile
    return () => { mq.removeEventListener("change", set); clearTimeout(timer); cancelAnimationFrame(raf); };
  }, []);
  const setLite = (v) => { try { localStorage.setItem("w3d-lite", v ? "1" : "0"); } catch {} setP((x) => ({ ...x, lite: v })); };
  return { ...p, setLite };
}