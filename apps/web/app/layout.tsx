import type { Metadata, Viewport } from "next";
import { Geist_Mono, Manrope, Urbanist } from "next/font/google";
import { Toaster } from "sonner";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import "./globals.css";

/* Urbanist sets the display voice; Manrope carries the reading text. */
const urbanist = Urbanist({
  subsets: ["latin"],
  variable: "--font-urbanist",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Vidyoza. Download videos from YouTube, TikTok, Instagram and more",
    template: "%s · Vidyoza",
  },
  description:
    "Free video downloader for YouTube, TikTok, Instagram, X and Facebook. Any quality from 4K to 144p, audio extraction, live progress. No accounts, no watermarks.",
  keywords: [
    "video downloader",
    "youtube downloader",
    "tiktok downloader",
    "instagram downloader",
    "twitter downloader",
    "facebook downloader",
    "mp3 converter",
  ],
  openGraph: {
    type: "website",
    siteName: "Vidyoza",
    title: "Vidyoza. Any video, saved in seconds.",
    description:
      "Free video downloader with live progress, every quality from 4K to 144p, and audio extraction.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Vidyoza. Any video, saved in seconds.",
    description:
      "Free video downloader with live progress, every quality from 4K to 144p, and audio extraction.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eeece8" },
    { media: "(prefers-color-scheme: dark)", color: "#1c1a18" },
  ],
  width: "device-width",
  initialScale: 1,
};

/*
  The next/font variables must sit on <html>: globals.css builds --sans and
  --display from them at :root, and a var() inside a custom property resolves
  against the element the property is declared on. Scoped to <body> they would
  be invisible to those :root rules.
*/
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      id="top"
      className={`${urbanist.variable} ${manrope.variable} ${geistMono.variable}`}
    >
      <body className="antialiased">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-fg focus:px-5 focus:py-2.5 focus:text-sm focus:font-medium focus:text-bg"
        >
          Skip to content
        </a>
        <SmoothScroll>
          <Navbar />
          <main id="content" className="relative">
            {children}
          </main>
          <Footer />
        </SmoothScroll>
        {/* Styling lives in globals.css (.vz-toast) so the toast can use the
            same glass, accent and easing tokens as the rest of the surface. */}
        <Toaster
          position="bottom-center"
          offset={28}
          gap={10}
          duration={4500}
          visibleToasts={3}
          toastOptions={{ unstyled: true, className: "vz-toast" }}
        />
      </body>
    </html>
  );
}
