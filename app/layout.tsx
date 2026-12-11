import "./globals.css";

export const metadata = { title: "Weather 3D Dashboard" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}