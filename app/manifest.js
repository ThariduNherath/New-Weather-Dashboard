export default function manifest() {
  return {
    name: "Weather Pro", short_name: "Weather", description: "Live weather, radar, wind and forecasts",
    start_url: "/", scope: "/", display: "standalone", orientation: "portrait",
    background_color: "#050914", theme_color: "#050914",
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}