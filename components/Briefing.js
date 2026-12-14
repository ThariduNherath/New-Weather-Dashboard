"use client";
import { Sunrise, Shirt, Car, Trophy } from "lucide-react";
import { activityScores } from "../lib/activity";
import { useT } from "../lib/i18n";

export default function Briefing({ h, c, d, aqi, sr, ss, name, label, cv }) {
  const { t } = useT();
  const hr = +c.time.slice(11, 13);
  const greet = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
  const f = c.apparent_temperature;
  const wet = h.slice(0, 12).filter((x) => (x.rain || 0) >= 50 || x.code >= 51);
  const storm = h.slice(0, 24).some((x) => x.code >= 95);

  const out = [f >= 32 ? "Light, breathable clothes, hat and sunglasses" : f >= 27 ? "T-shirt and light cotton clothes" : f >= 20 ? "Light layers" : "Jacket recommended"];
  if (wet.length) out.push("Carry an umbrella or raincoat");
  if (d.uv_index_max[7] >= 8) out.push("Use SPF 50+ sunscreen");

  const com = [];
  if (storm) com.push("Avoid travel during thunderstorms");
  else if (wet.length) com.push("Leave early, wet roads will be slow");
  if (c.wind_gusts_10m >= 40) com.push("Strong winds, take care on two-wheelers");
  if (aqi > 100) com.push("Poor air, wear a mask in traffic");
  if (!com.length) com.push("Roads should be clear");

  const top = [...activityScores({ h, c, d, aqi, sr, ss })].sort((a, b) => b.best - a.best)[0];
  const when = top.start === 0 ? "now" : `${top.tmr ? "tomorrow " : ""}${top.from}–${top.to}`;

  const Box = ({ icon: I, title, items }) => (
    <div className="tile p-4">
      <p className="flex items-center gap-2 text-xs uppercase tracking-wider opacity-60 mb-2"><I size={14} />{t(title)}</p>
      <ul className="space-y-1.5 text-sm">{items.map((x) => <li key={x}>{t(x)}</li>)}</ul>
    </div>
  );

  return (
    <div>
      <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest opacity-70 mb-3"><Sunrise size={15} />{t("Daily briefing")}</h2>
      <p className="text-2xl font-light">{t(greet)}, {name}</p>
      <p className="text-sm opacity-70 mb-4">{label} · {Math.round(cv(c.temperature_2m))}° · H {Math.round(cv(d.temperature_2m_max[7]))}° L {Math.round(cv(d.temperature_2m_min[7]))}°{wet.length ? ` · ${t("Rain expected around")} ${wet[0].h}` : ""}</p>
      <div className="grid gap-3 md:grid-cols-3">
        <Box icon={Shirt} title="Outfit" items={out} />
        <Box icon={Car} title="Commute" items={com} />
        <Box icon={Trophy} title="Best activity" items={[`${t(top.name)} · ${when} · ${top.best}/100`]} />
      </div>
    </div>
  );
}