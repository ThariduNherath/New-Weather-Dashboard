export const accentFor = (k, day, f) =>
  !day ? (k === "clear" ? "#818cf8" : "#6366f1")
  : (f < 0.12 || f > 0.88) && (k === "clear" || k === "cloud") ? "#fb923c"
  : { clear: "#38bdf8", cloud: "#7dd3fc", rain: "#60a5fa", storm: "#a78bfa", snow: "#bae6fd" }[k] || "#38bdf8";

// day/night + sun position for any hour, based on today's sunrise/sunset (ms)
export function skyAt(h, sr, ss) {
  const D = 864e5, len = ss - sr, tod = (((new Date(h.t).getTime() - sr) % D) + D) % D;
  return { day: tod <= len, f: tod <= len ? tod / len : 1 };
}