import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Кухня — рецепты и КБЖУ",
    template: "%s · Кухня",
  },
  description:
    "Личная база рецептов с автоматическим расчётом калорий и КБЖУ, дневник питания и подбор блюд под остаток дня.",
};

export const viewport: Viewport = {
  themeColor: "#f5f5f0",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className="font-sans">{children}</body>
    </html>
  );
}
