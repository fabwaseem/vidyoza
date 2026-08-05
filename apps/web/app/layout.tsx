import type { Metadata, Viewport } from "next";
import { Syne, Urbanist } from "next/font/google";
import { Toaster } from "sonner";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { Atmosphere } from "@/components/motion/Atmosphere";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import "./globals.css";

const urbanist = Urbanist({
  subsets: ["latin"],
  variable: "--font-urbanist",
  display: "swap",
});

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Vidyoza — Download videos from YouTube, Instagram, TikTok & more",
    template: "%s · Vidyoza",
  },
  description:
    "Free social media video downloader. Save video and audio from YouTube, Instagram, TikTok, X/Twitter and Facebook in any quality — fast, private, no watermarks.",
  keywords: [
    "video downloader",
    "youtube downloader",
    "instagram downloader",
    "tiktok downloader",
    "twitter downloader",
    "facebook downloader",
    "mp3 converter",
  ],
  openGraph: {
    type: "website",
    siteName: "Vidyoza",
    title: "Vidyoza — Save any video. Any platform.",
    description:
      "Free social media video downloader with live progress, every quality from 4K to 144p, and audio extraction.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Vidyoza — Save any video. Any platform.",
    description:
      "Free social media video downloader with live progress, every quality from 4K to 144p, and audio extraction.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#101014",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" id="top">
      <body className={`${urbanist.variable} ${syne.variable} noise antialiased`}>
        <SmoothScroll>
          <Atmosphere />
          <Navbar />
          <main className="relative">{children}</main>
          <Footer />
        </SmoothScroll>
        <Toaster
          position="bottom-center"
          theme="dark"
          toastOptions={{
            style: {
              background: "oklch(0.2 0.015 270 / 90%)",
              backdropFilter: "blur(16px)",
              border: "1px solid oklch(1 0 0 / 10%)",
              color: "oklch(0.96 0.005 260)",
            },
          }}
        />
      </body>
    </html>
  );
}
