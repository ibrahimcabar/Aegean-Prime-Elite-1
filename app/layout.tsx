
import type { Metadata, Viewport } from "next";
import "./globals.css";

import { headers } from "next/headers";
import CookieConsent from "./components/CookieConsent";
import PWARegister from "./components/PWARegister";
import BrowserUpdate from "./components/BrowserUpdate";
import ConnectionStatus from "./components/ConnectionStatus";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#102E24",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://veloraprimeelite.com"),

  applicationName: "Velora Prime Elite",

  appleWebApp: {
    capable: true,
    title: "Velora",
    statusBarStyle: "default",
  },

  icons: {
    apple: "/icons/icon-192.png",
  },

  openGraph: {
    title: "Velora Prime Elite | Luxury Global Real Estate",
    description:
      "Discover luxury villas, premium properties and international real estate investment opportunities with Velora Prime Elite.",
    siteName: "Velora Prime Elite",
  },

  twitter: {
    card: "summary_large_image",
    title: "Velora Prime Elite | Luxury Global Real Estate",
    description:
      "Discover luxury villas, premium properties and international real estate opportunities with Velora Prime Elite.",
  },

  title: "Velora Prime Elite | Luxury Global Real Estate",

  description:
    "Explore exceptional luxury properties, villas, apartments and real estate investment opportunities worldwide with Velora Prime Elite.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const requestHeaders = await headers();

  const requestedLanguage =
    requestHeaders.get("x-site-language");

  const supportedLanguages = [
    "en",
    "tr",
    "de",
    "ru",
    "ar",
  ];

  const language =
    requestedLanguage &&
    supportedLanguages.includes(requestedLanguage)
      ? requestedLanguage
      : "en";

  return (
    <html lang={language}>
      <body>
        {children}

        <CookieConsent language={language} />
        <PWARegister />
        <BrowserUpdate language={language} />
        <ConnectionStatus language={language} />
      </body>
    </html>
  );
}
