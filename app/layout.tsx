import "./globals.css";
import PWA from "../components/PWA";

export const metadata = {
  title: "Weather Pro",
  description: "Live weather, radar, wind and forecasts",
  applicationName: "Weather Pro",
  appleWebApp: { capable: true, title: "Weather Pro", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/192", apple: "/icons/180" },
};
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#050914" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}<PWA /></body>
    </html>
  );
}