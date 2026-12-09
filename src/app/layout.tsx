import type { Metadata } from "next";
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
