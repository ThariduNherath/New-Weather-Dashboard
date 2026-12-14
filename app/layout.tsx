import type { ReactNode } from "react";
import "./globals.css";
import PWA from "../components/PWA";
import { LangProvider } from "../lib/i18n";

export const metadata = {
  title: "Weather Pro",
  description: "Live weather, radar, wind and forecasts",
  applicationName: "Weather Pro",
  appleWebApp: { capable: true, title: "Weather Pro", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/192", apple: "/icons/180" },
};
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#050914" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body><LangProvider>{children}</LangProvider><PWA /></body>
    </html>
  );
}