import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./sr12-theme.css";
import "./auth.css";
import "./streak.css";
import "./mascot.css";
import "./leaves.css";
import "./finance.css";
import "./history.css";
import "./mobile-nav.css";
import "./qr-pocket.css";

export const metadata: Metadata = {
  title: "Sistem Gudang SR12",
  description: "Pemantauan stok gudang dan notifikasi pesanan",
  manifest: "/manifest.webmanifest"
};

export const viewport: Viewport = {
  themeColor: "#fbf5ea",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
