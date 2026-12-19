import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./sr12-theme.css";
import "./auth.css";
import "./streak.css";
import "./mascot.css";
import "./leaves.css";
import "./christmas.css";
import "./ramadan.css";
import "./valentine.css";
import "./finance.css";
import "./pos.css";
import "./history.css";
import "./mobile-nav.css";
import "./qr-pocket.css";
import "./palettes.css";
import "./decor.css";
import "./notif.css";


export const metadata: Metadata = {
  title: "GudangKu",
  description: "Aplikasi manajemen gudang",
  manifest: "/manifest.json",
  applicationName: "GudangKu",
  appleWebApp: {
    capable: true,
    title: "GudangKu",
    statusBarStyle: "default"
  }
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
  return <html lang="id" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: `try{var p=localStorage.getItem("gudangsync-palette-v1");if(p&&p!=="kardus")document.documentElement.dataset.palette=p;var t=localStorage.getItem("gudangsync-theme-v1");if(t==="dark")document.documentElement.dataset.theme="dark"}catch(e){}` }} /></head><body suppressHydrationWarning>{children}</body></html>;
}
