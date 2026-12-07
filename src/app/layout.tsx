import type { Metadata, Viewport } from "next";
import { Anybody, Big_Shoulders_Stencil, Instrument_Sans } from "next/font/google";
import "./globals.css";
const display = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--display" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--body" });
const stencil = Big_Shoulders_Stencil({ subsets: ["latin"], weight: ["800"], variable: "--stencil" });
export const metadata: Metadata = {
  title: "Whosasking: stops you typing into fake login pages",
  description: "A browser extension that reads the page before you type, on your device, and steps in when it isn't who it says it is.",
};
export const viewport: Viewport = { themeColor: "#f7e52b" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${display.variable} ${body.variable} ${stencil.variable}`}><body>{children}</body></html>;
}
