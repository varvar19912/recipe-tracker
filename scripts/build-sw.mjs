import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const outDir = path.join(root, "out");
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/$/, "");

const INCLUDED = new Set([
  ".html",
  ".js",
  ".css",
  ".json",
  ".webmanifest",
  ".png",
  ".ico",
  ".svg",
  ".txt",
  ".woff",
  ".woff2",
]);

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const result = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      result.push(...(await walk(full)));
    } else {
      result.push(full);
    }
  }
  return result;
}

function toUrl(relativePath) {
  const posix = relativePath.split(path.sep).join("/");
  const withBase = `${basePath}/${posix}`.replace(/\/{2,}/g, "/");
  if (withBase.endsWith("/index.html")) {
    return withBase.slice(0, -"index.html".length);
  }
  if (withBase === "/index.html") return "/";
  return withBase;
}

async function main() {
  try {
    await stat(outDir);
  } catch {
    console.error("Папка out не найдена. Сначала выполните next build.");
    process.exit(1);
  }

  const files = await walk(outDir);
  const urls = [];

  for (const file of files) {
    const relative = path.relative(outDir, file);
    if (relative === "sw.js") continue;
    if (!INCLUDED.has(path.extname(file).toLowerCase())) continue;
    urls.push(toUrl(relative));
  }

  const unique = [...new Set(urls)].sort();
  const template = await readFile(path.join(root, "public", "sw.js"), "utf8");
  const buildId = Date.now().toString(36);
  const sw = template
    .replaceAll("__BUILD_ID__", buildId)
    .replaceAll("__PRECACHE__", JSON.stringify(unique, null, 2));

  await writeFile(path.join(outDir, "sw.js"), sw, "utf8");
  await writeFile(
    path.join(outDir, "robots.txt"),
    "User-agent: *\nDisallow: /\n",
    "utf8",
  );

  console.log(`Service worker: ${unique.length} файлов в предзагрузке (${buildId}).`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
