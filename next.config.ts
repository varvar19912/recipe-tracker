import path from "node:path";
import type { NextConfig } from "next";

/**
 * Приложение полностью локальное: собирается в статические файлы,
 * данные живут в IndexedDB на устройстве.
 *
 * Если приложение размещается в подпапке (например, GitHub Pages),
 * задайте NEXT_PUBLIC_BASE_PATH=/имя-репозитория при сборке.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/$/, "") || undefined;

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  assetPrefix: basePath,
  images: { unoptimized: true },
  outputFileTracingRoot: path.join(__dirname),
};

export default nextConfig;
