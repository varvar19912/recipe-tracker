export type VideoEmbed =
  | { type: "iframe"; src: string; provider: string }
  | { type: "link"; href: string; provider: string };

function youtubeId(url: URL): string | null {
  if (url.hostname === "youtu.be") return url.pathname.slice(1).split("/")[0] || null;
  if (url.pathname.startsWith("/shorts/")) return url.pathname.split("/")[2] || null;
  if (url.pathname.startsWith("/embed/")) return url.pathname.split("/")[2] || null;
  return url.searchParams.get("v");
}

export function parseVideoUrl(raw: string | null | undefined): VideoEmbed | null {
  if (!raw) return null;

  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, "");

  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtu.be") {
    const id = youtubeId(url);
    if (!id) return null;
    return {
      type: "iframe",
      src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`,
      provider: "YouTube",
    };
  }

  if (host === "rutube.ru") {
    const match = url.pathname.match(/\/video\/([a-f0-9]{32})/i);
    if (!match) return { type: "link", href: raw, provider: "Rutube" };
    return {
      type: "iframe",
      src: `https://rutube.ru/play/embed/${match[1]}`,
      provider: "Rutube",
    };
  }

  if (host === "vk.com" || host === "vkvideo.ru" || host === "m.vk.com") {
    const match = url.pathname.match(/video(-?\d+)_(\d+)/);
    if (!match) return { type: "link", href: raw, provider: "VK Видео" };
    return {
      type: "iframe",
      src: `https://vk.com/video_ext.php?oid=${match[1]}&id=${match[2]}&hd=2`,
      provider: "VK Видео",
    };
  }

  return { type: "link", href: raw, provider: "Видео" };
}
