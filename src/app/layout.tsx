import type { Metadata, Viewport } from "next";
import "./globals.css";

import { PwaSetup } from "@/components/pwa-setup";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/$/, "") || "";

export const metadata: Metadata = {
  title: {
    default: "Кухня — рецепты и КБЖУ",
    template: "%s · Кухня",
  },
  description:
    "Личная база рецептов с автоматическим расчётом калорий и КБЖУ, дневник питания и подбор блюд под остаток дня. Все данные хранятся только на этом устройстве.",
  applicationName: "Кухня",
  manifest: `${basePath}/manifest.webmanifest`,
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Кухня",
  },
  icons: {
    icon: [
      { url: `${basePath}/icons/icon-192.png`, sizes: "192x192", type: "image/png" },
      { url: `${basePath}/icons/icon-512.png`, sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: `${basePath}/icons/apple-touch-icon.png`, sizes: "180x180" }],
  },
  robots: { index: false, follow: false },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#cfd9e3",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className="font-sans">
        {children}
        <PwaSetup />
      </body>
    </html>
  );
}
