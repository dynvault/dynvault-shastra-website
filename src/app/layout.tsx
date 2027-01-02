import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { site } from "@/content/site";
import { ARRIVAL_SCRIPT } from "@/lib/arrival";
import { LANDING_SCRIPT } from "@/lib/landing";
import "lenis/dist/lenis.css";
import "./globals.css";

// The Dynvault website's typeface, self-hosted (SIL OFL 1.1, see src/fonts/OFL.txt) so builds
// do not depend on reaching Google Fonts.
const hostGrotesk = localFont({
  src: "../fonts/HostGroteskVariable-latin.woff2",
  variable: "--font-host",
  weight: "300 800",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: site.url ? new URL(site.url) : undefined,
  title: site.title,
  description: site.description,
  applicationName: site.name,
  alternates: site.url ? { canonical: "/" } : undefined,
  openGraph: {
    type: "website",
    siteName: site.name,
    title: site.title,
    description: site.description,
    locale: "en_IN",
  },
  twitter: { card: "summary_large_image", title: site.title, description: site.description },
  // Set in site.ts.
  robots: site.allowIndexing ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#b9ceff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={hostGrotesk.variable}
      suppressHydrationWarning
    >
      <head>
        {/* Enables scroll-story layouts before first paint; without JS the page stays a normal document.
            Then: a refresh opens where the page was left (lib/landing), and
            a visitor from Dynvault arrives with the mark (lib/arrival). */}
        <script dangerouslySetInnerHTML={{ __html: `document.documentElement.classList.add("js");${LANDING_SCRIPT};${ARRIVAL_SCRIPT}` }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
        <SmoothScroll />
      </body>
    </html>
  );
}
