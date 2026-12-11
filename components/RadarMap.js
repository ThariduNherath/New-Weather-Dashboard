"use client";
import { useEffect, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, useMap } from "react-leaflet";
import { Play, Pause } from "lucide-react";
import "leaflet/dist/leaflet.css";

function Fly({ pos }) {
  const m = useMap();
  useEffect(() => { m.setView(pos, m.getZoom(), { animate: false }); }, [pos[0], pos[1]]);
  return null;
}

export default function RadarMap({ lat, lon }) {
  const [frames, setFrames] = useState([]);
  const [host, setHost] = useState("");
  const [pastN, setPastN] = useState(0);
  const [i, setI] = useState(0);
  const [play, setPlay] = useState(true);

  useEffect(() => {
    let off = false;
    fetch("https://api.rainviewer.com/public/weather-maps.json")
      .then((r) => r.json())
      .then((j) => {
        if (off) return;
        setHost(j.host);
        setFrames([...j.radar.past, ...(j.radar.nowcast || [])]);
        setPastN(j.radar.past.length);
        setI(j.radar.past.length - 1);
      })
      .catch(() => {});
    return () => { off = true; };
  }, []);

  useEffect(() => {
    if (!play || !frames.length) return;
    const t = setInterval(() => setI((x) => (x + 1) % frames.length), 800);
    return () => clearInterval(t);
  }, [play, frames.length]);

  const f = frames[i];
  return (
    <div className="relative h-72 md:h-[26rem] overflow-hidden rounded-2xl">
      <MapContainer key="radar-map" center={[lat, lon]} zoom={6} minZoom={3} maxZoom={9} style={{ height: "100%", width: "100%" }} scrollWheelZoom={false}>
        <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" attribution="Tiles © Esri" />
        {frames.map((fr, k) => (
          <TileLayer key={fr.path} url={`${host}${fr.path}/256/{z}/{x}/{y}/4/1_1.png`} opacity={k === i ? 0.85 : 0} maxNativeZoom={7} zIndex={10} />
        ))}
        <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}" zIndex={20} />
        <CircleMarker center={[lat, lon]} radius={14} pathOptions={{ color: "#f472b6", weight: 1, fillOpacity: 0.15 }} />
        <CircleMarker center={[lat, lon]} radius={5} pathOptions={{ color: "#fff", weight: 2, fillColor: "#f472b6", fillOpacity: 1 }} />
        <Fly pos={[lat, lon]} />
      </MapContainer>
      {f && (
        <div className="radar-bar absolute bottom-3 left-3 right-3 z-[1000] flex items-center gap-3 rounded-xl bg-slate-900/70 backdrop-blur-md text-white px-3 py-2 text-xs">
          <button onClick={() => setPlay(!play)} aria-label="Play/Pause">{play ? <Pause size={16} /> : <Play size={16} />}</button>
          <input type="range" min="0" max={frames.length - 1} value={i} onChange={(e) => { setPlay(false); setI(+e.target.value); }} className="flex-1" />
          <span className="tabular-nums whitespace-nowrap">
            {new Date(f.time * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            <span className={`ml-2 ${i >= pastN ? "text-amber-300" : "text-sky-300"}`}>{i >= pastN ? "Forecast" : "Live"}</span>
          </span>
        </div>
      )}
    </div>
  );
}