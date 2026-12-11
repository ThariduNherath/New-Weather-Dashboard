"use client";
import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

const NX = 4, NY = 3;

function Flow() {
  const map = useMap();
  const cv = useRef(null);
  const grid = useRef(null);
  const [max, setMax] = useState(0);

  useEffect(() => {
    let timer, off = false;
    const load = () => {
      if (off) return;
      let b;
      try { b = map.getBounds(); } catch { return; }
      const s = b.getSouth(), n = b.getNorth(), w = b.getWest(), e = b.getEast();
      const la = [], lo = [];
      for (let j = 0; j < NY; j++)
        for (let i = 0; i < NX; i++) {
          la.push(Math.max(-85, Math.min(85, n - ((n - s) * j) / (NY - 1))).toFixed(2));
          lo.push(((((w + ((e - w) * i) / (NX - 1)) + 540) % 360) - 180).toFixed(2));
        }
      fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=wind_speed_10m,wind_direction_10m`)
        .then((r) => r.json())
        .then((a) => {
          if (off) return;
          const arr = Array.isArray(a) ? a : [a];
          if (!arr[0]?.current) return;
          grid.current = arr.map((p) => {
            const sp = p.current.wind_speed_10m, r = (p.current.wind_direction_10m * Math.PI) / 180;
            return [-sp * Math.sin(r), -sp * Math.cos(r), sp];
          });
          setMax(Math.max(...grid.current.map((g) => g[2])));
        })
        .catch(() => {});
    };
    const deb = () => { clearTimeout(timer); timer = setTimeout(load, 2500); };
    map.whenReady(load);
    map.on("moveend", deb);
    return () => { off = true; clearTimeout(timer); map.off("moveend", deb); };
  }, [map]);

  useEffect(() => {
    const c = cv.current, x = c.getContext("2d"), box = map.getContainer();
    let W, H, raf, P = [];
    const spawn = (p = {}) => { p.x = Math.random() * W; p.y = Math.random() * H; p.a = 0; p.m = 50 + Math.random() * 90; return p; };
    const init = () => {
      W = c.width = box.clientWidth || 600; H = c.height = box.clientHeight || 400;
      x.clearRect(0, 0, W, H);
      P = Array.from({ length: Math.min(900, Math.floor((W * H) / 700)) }, () => spawn());
    };
    init();
    map.on("resize zoomstart movestart", init);

    const sample = (px, py) => {
      const g = grid.current;
      if (!g) return [0, 0, 0];
      const gx = Math.min(NX - 1.001, Math.max(0, (px / W) * (NX - 1))), gy = Math.min(NY - 1.001, Math.max(0, (py / H) * (NY - 1)));
      const i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j;
      const at = (a, b) => g[b * NX + a];
      return [0, 1, 2].map((k) => at(i, j)[k] * (1 - fx) * (1 - fy) + at(i + 1, j)[k] * fx * (1 - fy) + at(i, j + 1)[k] * (1 - fx) * fy + at(i + 1, j + 1)[k] * fx * fy);
    };

    const loop = () => {
      x.globalCompositeOperation = "destination-out";
      x.fillStyle = "rgba(0,0,0,.08)"; x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = "source-over";
      x.lineWidth = 1.4;
      for (const p of P) {
        const [u, v, sp] = sample(p.x, p.y);
        if (sp > 0.1) {
          const k = 0.5 + sp * 0.06, nx = p.x + (u / sp) * k, ny = p.y - (v / sp) * k;
          x.strokeStyle = `hsla(${200 + Math.min(sp, 45) * 3.2},95%,62%,${Math.min(1, p.a / 15)})`;
          x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(nx, ny); x.stroke();
          p.x = nx; p.y = ny;
        }
        p.a++;
        if (p.a > p.m || p.x < 0 || p.x > W || p.y < 0 || p.y > H) spawn(p);
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); map.off("resize zoomstart movestart", init); };
  }, [map]);

  return (
    <>
      <canvas ref={cv} className="absolute inset-0 pointer-events-none" style={{ zIndex: 450 }} />
      <div className="absolute bottom-3 left-3 z-[1000] rounded-xl bg-black/60 text-white px-3 py-2 text-xs flex items-center gap-2">
        <span>Calm</span>
        <span className="h-2 w-28 rounded" style={{ background: "linear-gradient(90deg,hsl(200,95%,62%),hsl(260,95%,62%),hsl(330,95%,62%))" }} />
        <span>{max ? `${Math.round(max)} km/h` : "…"}</span>
      </div>
    </>
  );
}

function Fly({ pos }) {
  const m = useMap();
  useEffect(() => { m.setView(pos, m.getZoom(), { animate: false }); }, [pos[0], pos[1]]);
  return null;
}

export default function WindMap({ lat, lon }) {
  return (
    <div className="relative h-80 md:h-[26rem] overflow-hidden rounded-2xl">
      <MapContainer key="wind-map" center={[lat, lon]} zoom={5} minZoom={3} maxZoom={8} style={{ height: "100%", width: "100%" }} scrollWheelZoom={false}>
        <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" attribution="Tiles © Esri" />
        <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}" zIndex={20} />
        <CircleMarker center={[lat, lon]} radius={7} pathOptions={{ color: "#fff", weight: 2, fillColor: "#f472b6", fillOpacity: 1 }} />
        <Fly pos={[lat, lon]} />
        <Flow />
      </MapContainer>
    </div>
  );
}