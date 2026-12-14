"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { Languages } from "lucide-react";

const SI = {
  Humidity: "ආර්ද්‍රතාව", Wind: "සුළඟ", Pressure: "පීඩනය", "UV Index": "UV දර්ශකය", "Rain today": "අද වැසි", "Feels like": "දැනෙන උෂ්ණත්වය",
  Clear: "පැහැදිලි", "Partly cloudy": "අර්ධ වලාකුළු", Fog: "මීදුම", Drizzle: "සිහින් වැසි", Rain: "වැසි", Snow: "හිම", Showers: "වැසි වාරි", Thunderstorm: "ගිගුරුම් සහිත වැසි",
  "Next 48 hours": "ඉදිරි පැය 48", "Temperature · 24h": "උෂ්ණත්වය · පැය 24", "Air quality": "වායු ගුණත්වය", "Sun path": "සූර්ය මාර්ගය",
  "Moon & golden hour": "සඳ සහ රන්වන් පැය", "Live wind flow": "සජීවී සුළං ප්‍රවාහය", "Live radar & satellite": "සජීවී රේඩාර් සහ චන්ද්‍රිකා",
  "Live rain radar": "සජීවී වැසි රේඩාරය", "Compare cities": "නගර සසඳන්න", "7-day forecast": "දින 7 අනාවැකිය", "Rain nowcast": "ඉක්මන් වැසි අනාවැකිය",
  "Activity score": "ක්‍රියාකාරකම් ලකුණු", Running: "ධාවනය", Cycling: "පාපැදි ගමන", Beach: "වෙරළ", Laundry: "රෙදි වේළීම", Photography: "ඡායාරූපකරණය",
  Excellent: "විශිෂ්ටයි", Good: "හොඳයි", Fair: "සාමාන්‍යයි", Poor: "දුර්වලයි", Today: "අද", Retry: "නැවත උත්සාහ කරන්න",
  Customize: "සකසන්න", Done: "අවසන්", Reset: "යළි පිහිටුවන්න", Ambience: "පරිසර ශබ්ද", "Install app": "යෙදුම ස්ථාපනය",
  "High chance of rain. Carry an umbrella.": "වැසි ඇතිවීමට ඉඩ වැඩියි. කුඩයක් රැගෙන යන්න.",
  "Very high UV. Use sunscreen.": "UV අධිකයි. සන්ස්ක්‍රීන් භාවිතා කරන්න.",
  "Hot outside. Stay hydrated.": "පිටත උණුසුමයි. ජලය බොන්න.",
  "Pleasant conditions. Enjoy your day.": "සුවදායක කාලගුණයකි. දවස විනෝදයෙන් ගත කරන්න.",
  "Daily briefing": "දෛනික සාරාංශය", "Good morning": "සුබ උදෑසනක්", "Good afternoon": "සුබ දහවලක්", "Good evening": "සුබ සන්ධ්‍යාවක්",
  Outfit: "ඇඳුම්", Commute: "ගමනාගමනය", "Best activity": "හොඳම ක්‍රියාකාරකම", Best: "හොඳම",
  "Light, breathable clothes, hat and sunglasses": "සැහැල්ලු, හුළං රිංගන ඇඳුම්, තොප්පියක් සහ අව් කණ්ණාඩියක්",
  "T-shirt and light cotton clothes": "ටී-ෂර්ට් සහ සැහැල්ලු කපු ඇඳුම්", "Light layers": "සැහැල්ලු ඇඳුම් කිහිපයක්", "Jacket recommended": "කබායක් රැගෙන යන්න",
  "Carry an umbrella or raincoat": "කුඩයක් හෝ වැසි කබායක් රැගෙන යන්න", "Use SPF 50+ sunscreen": "SPF 50+ සන්ස්ක්‍රීන් භාවිතා කරන්න",
  "Avoid travel during thunderstorms": "ගිගුරුම් සහිත වැසි අතරතුර ගමන් කිරීමෙන් වළකින්න",
  "Leave early, wet roads will be slow": "කලින් පිටත් වන්න, තෙත් මාර්ග නිසා ගමන ප්‍රමාද විය හැක",
  "Strong winds, take care on two-wheelers": "තද සුළං, යතුරුපැදි පැදවීමේදී ප්‍රවේශම් වන්න",
  "Poor air, wear a mask in traffic": "වාතය අපිරිසිදුයි, ගමනේදී මුඛ ආවරණයක් පළඳින්න",
  "Roads should be clear": "මාර්ග පැහැදිලි විය හැක", "Rain expected around": "වැසි බලාපොරොත්තු වන වේලාව",
  "My cities": "මගේ නගර", "Tide & sea level": "වඩදිය බාදිය සහ මුහුදු මට්ටම", "Dust & air forecast": "දූවිලි සහ වාත අනාවැකිය",
  "Thunderstorm risk": "ගිගුරුම් අවදානම", "Monsoon tracker": "මෝසම් නිරීක්ෂකය", "Farm & fishing": "ගොවිතැන සහ ධීවර",
  "Rain alerts": "වැසි දැනුම්දීම්", "Rain alerts are on": "වැසි දැනුම්දීම් සක්‍රියයි", "Rain soon": "ටික වේලාවකින් වැසි",
  "Rain expected in about": "වැසි පැමිණීමට ආසන්න වශයෙන්", min: "මිනිත්තු",
  "Alerts & cyclone": "අනතුරු ඇඟවීම් සහ සුළි සුළං", "UV index · today": "UV දර්ශකය · අද", "Compared to last year": "පසුගිය වසරට සාපේක්ෂව",
  "7-day heatmap": "දින 7 උණුසුම් සිතියම", "Trend & prediction": "ප්‍රවණතාව සහ අනාවැකිය", "Search any city…": "ඕනෑම නගරයක් සොයන්න…",
};

const Ctx = createContext({ lang: "en", setLang() {}, t: (s) => s });

export function LangProvider({ children }) {
  const [lang, setL] = useState("en");
  useEffect(() => { try { const l = localStorage.getItem("w3d-lang"); if (l) setL(l); } catch {} }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const setLang = (l) => { setL(l); try { localStorage.setItem("w3d-lang", l); } catch {} };
  const t = (s) => (lang === "si" && SI[s]) || s;
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export const useT = () => useContext(Ctx);

export function LangToggle() {
  const { lang, setLang } = useT();
  return (
    <button type="button" onClick={() => setLang(lang === "en" ? "si" : "en")} className="chip !pr-3" aria-label="Language">
      <Languages size={14} />{lang === "en" ? "සිංහල" : "English"}
    </button>
  );
}