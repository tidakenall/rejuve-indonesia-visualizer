import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: "the side : rejuve menu lab",
  description:
    "Interactive botanical menu lab for 76 verified Re.juve Indonesia cold-pressed juices, elixirs, shots, smoothies, plant-based milks, and coffee.",
  icons: {
    icon: "/favicon.svg",
  },
};

/* Draw under the notch and home indicator; fixed chrome pads itself back with --safe-*.
 * Every page opens on the obsidian hero, so the browser bar matches it in both themes. */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#090a09",
};

/* Pre-paint theme script via Next.js beforeInteractive (prevents FOUC & avoids App Router <head> hydration drift). */
const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('satung-theme');if(t==='light'||t==='dark'){document.documentElement.dataset.theme=t;}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Script id="satung-theme-init" strategy="beforeInteractive">
          {THEME_INIT_SCRIPT}
        </Script>
        {children}
      </body>
    </html>
  );
}
