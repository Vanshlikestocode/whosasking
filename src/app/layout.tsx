import type { Metadata, Viewport } from "next";
import { Anybody, Big_Shoulders_Stencil, Instrument_Sans } from "next/font/google";
import "./globals.css";
const display = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--display" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--body" });
const stencil = Big_Shoulders_Stencil({ subsets: ["latin"], weight: ["800"], variable: "--stencil" });
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:4290"),
  openGraph: { type: "website", siteName: "Whosasking", images: [{ url: "/og.png", width: 1200, height: 630, alt: "A fake login page propped up like a stage set" }] },
  twitter: { card: "summary_large_image" },
  title: "Whosasking: a warning before you type into a fake login page",
  description: "A browser extension that reads the page before you type, on your device, and steps in when it spots a fake.",
};
export const viewport: Viewport = { themeColor: "#f7e52b" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${display.variable} ${body.variable} ${stencil.variable}`}><body>{children}</body></html>;
}
