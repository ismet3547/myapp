import type { Metadata } from "next";
import "@fontsource-variable/instrument-sans";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "./globals.css";
import { brand } from "@/lib/brand";
import { appOrigin } from "@/lib/server-config";

export const metadata: Metadata = {
  metadataBase: new URL(appOrigin()),
  title: { default: brand.name + " — " + brand.tagline, template: "%s | " + brand.name },
  description: brand.description,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-scroll-behavior="smooth"><body><a className="skip-link" href="#main">Skip to content</a>{children}</body></html>;
}
