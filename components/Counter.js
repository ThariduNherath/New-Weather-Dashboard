"use client";
import { useEffect, useRef } from "react";
import { animate } from "framer-motion";

export default function Counter({ value, dec = 0 }) {
  const ref = useRef(null), prev = useRef(0);
  useEffect(() => {
    const a = animate(prev.current, value, {
      duration: 1,
      onUpdate: (v) => { if (ref.current) ref.current.textContent = v.toFixed(dec); },
    });
    prev.current = value;
    return () => a.stop();
  }, [value, dec]);
  return <span ref={ref} />;
}