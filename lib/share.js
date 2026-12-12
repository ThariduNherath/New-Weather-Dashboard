const G = { clear: ["#1565d8", "#9ed2ff"], cloud: ["#4a78b5", "#b8cfe6"], rain: ["#2b3547", "#5b6a7e"], storm: ["#141a26", "#3a4455"], snow: ["#6f8bb0", "#cfdbe8"] };

export async function shareCard({ name, temp, label, kind, day, hi, lo, stats }) {
  const W = 1080, H = 1350, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d"), F = "Inter, system-ui, sans-serif";
  const [a, b] = day ? G[kind] || G.clear : ["#02050f", "#18244a"];
  const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, a); bg.addColorStop(1, b);
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  const gl = x.createRadialGradient(820, 240, 0, 820, 240, 560);
  gl.addColorStop(0, day ? "rgba(255,240,200,.45)" : "rgba(150,170,255,.25)"); gl.addColorStop(1, "transparent");
  x.fillStyle = gl; x.fillRect(0, 0, W, H);
  if (!day) for (let i = 0; i < 140; i++) { x.fillStyle = `rgba(255,255,255,${0.2 + (i % 5) * 0.12})`; x.fillRect((i * 7919) % W, (i * 104729) % 700, 2, 2); }

  x.fillStyle = "#fff";
  x.font = `600 58px ${F}`; x.fillText(name, 80, 150);
  x.globalAlpha = 0.7; x.font = `400 32px ${F}`;
  x.fillText(new Date().toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long" }), 80, 205);
  x.globalAlpha = 1; x.font = `200 420px ${F}`; x.fillText(`${temp}°`, 60, 700);
  x.font = `400 64px ${F}`; x.fillText(label, 80, 800);
  x.globalAlpha = 0.7; x.font = `400 38px ${F}`; x.fillText(`H ${hi}°    L ${lo}°`, 80, 865); x.globalAlpha = 1;

  x.fillStyle = "rgba(255,255,255,.14)"; x.beginPath(); x.roundRect(60, 960, W - 120, 250, 36); x.fill();
  x.fillStyle = "#fff";
  stats.forEach(([k, v], i) => {
    const cx = 100 + i * ((W - 200) / stats.length);
    x.globalAlpha = 0.65; x.font = `400 28px ${F}`; x.fillText(k, cx, 1050);
    x.globalAlpha = 1; x.font = `500 40px ${F}`; x.fillText(String(v), cx, 1125);
  });
  x.globalAlpha = 0.55; x.font = `400 28px ${F}`; x.fillText("Weather Pro · Open-Meteo", 80, 1290);

  const blob = await new Promise((r) => c.toBlob(r, "image/png"));
  const file = new File([blob], `weather-${name}.png`, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: `Weather in ${name}` }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  const url = URL.createObjectURL(blob), el = document.createElement("a");
  el.href = url; el.download = file.name; el.click();
  setTimeout(() => URL.revokeObjectURL(url), 1e4);
}