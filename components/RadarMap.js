"use client";
import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, useMap } from "react-leaflet";
import { Play, Pause } from "lucide-react";
import "leaflet/dist/leaflet.css";

const GIBS = "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/";
const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/";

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
  const [radar, setRadar] = useState(true);
  const [sat, setSat] = useState("ir"); // off | ir | day

  const t = useMemo(() => {
    const n = Date.now();
    return {
      ir: new Date(Math.floor((n - 60 * 6e4) / 6e5) * 6e5).toISOString().slice(0, 19) + "Z", // Himawari ~1h latency
      day: new Date(n - 864e5).toISOString().slice(0, 10),
    };
  }, []);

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
    if (!play || !radar || !frames.length) return;
    const id = setInterval(() => setI((x) => (x + 1) % frames.length), 800);
    return () => clearInterval(id);
  }, [play, radar, frames.length]);

  const f = frames[i];
  const btn = (on) => `chip !py-1 !text-xs !bg-slate-900/70 backdrop-blur ${on ? "on !text-sky-300" : ""}`;

  return (
    <div>
      <div className="relative h-72 md:h-[26rem] overflow-hidden rounded-2xl">
        <MapContainer key="radar-map" center={[lat, lon]} zoom={6} minZoom={3} maxZoom={9} style={{ height: "100%", width: "100%" }} scrollWheelZoom={false}>
          <TileLayer url={`${ESRI}World_Imagery/MapServer/tile/{z}/{y}/{x}`} attribution="Tiles © Esri" />
          {sat === "ir" && (
            <TileLayer key={t.ir} url={`${GIBS}Himawari_AHI_Band13_Clean_Infrared/default/${t.ir}/GoogleMapsCompatible_Level6/{z}/{y}/{x}.png`}
              className="sat-ir" opacity={0.9} maxNativeZoom={6} zIndex={5} attribution="NASA GIBS / Himawari-9" />
          )}
          {sat === "day" && (
            <TileLayer key={t.day} url={`${GIBS}MODIS_Terra_CorrectedReflectance_TrueColor/default/${t.day}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`}
              maxNativeZoom={9} zIndex={5} attribution="NASA GIBS / MODIS" />
          )}
          {radar && frames.map((fr, k) => (
            <TileLayer key={fr.path} url={`${host}${fr.path}/256/{z}/{x}/{y}/4/1_1.png`} opacity={k === i ? 0.85 : 0} maxNativeZoom={7} zIndex={10} />
          ))}
          <TileLayer url={`${ESRI}Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}`} zIndex={20} />
          <CircleMarker center={[lat, lon]} radius={14} pathOptions={{ color: "#f472b6", weight: 1, fillOpacity: 0.15 }} />
          <CircleMarker center={[lat, lon]} radius={5} pathOptions={{ color: "#fff", weight: 2, fillColor: "#f472b6", fillOpacity: 1 }} />
          <Fly pos={[lat, lon]} />
        </MapContainer>

        <div className="absolute top-3 right-3 z-[1000] flex flex-col sm:flex-row gap-1.5">
          <button type="button" className={btn(radar)} onClick={() => setRadar(!radar)}>Rain radar</button>
          <button type="button" className={btn(sat === "ir")} onClick={() => setSat(sat === "ir" ? "off" : "ir")}>IR clouds</button>
          <button type="button" className={btn(sat === "day")} onClick={() => setSat(sat === "day" ? "off" : "day")}>True color</button>
        </div>

        {radar && f && (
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
      <p className="text-[11px] opacity-50 mt-2">
        IR clouds: Himawari-9 via NASA GIBS, about 1 h delay. Bright white = tall, cold cloud tops (heavy rain or thunder). True color: yesterday's MODIS pass.
      </p>
    </div>
  );
}