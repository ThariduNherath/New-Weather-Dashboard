"use client";
import { Sun, Moon, CloudSun, CloudMoon, Cloud, CloudFog, CloudDrizzle, CloudRain, CloudSnow, CloudLightning } from "lucide-react";

export default function WIcon({ code, day = true, ...p }) {
  const I =
    code === 0 ? (day ? Sun : Moon) :
    code <= 2 ? (day ? CloudSun : CloudMoon) :
    code === 3 ? Cloud :
    code <= 48 ? CloudFog :
    code <= 57 ? CloudDrizzle :
    code <= 67 ? CloudRain :
    code <= 77 ? CloudSnow :
    code <= 82 ? CloudRain :
    code <= 86 ? CloudSnow : CloudLightning;
  return <I strokeWidth={1.5} {...p} />;
}