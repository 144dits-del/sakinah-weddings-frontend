import type { EventItem } from "@/lib/types/invitation-data";

export function safeImageUrl(value: string | undefined): string | null {
  if (value && /^data:image\/(?:jpeg|png|webp);base64,[a-z\d+/=]+$/i.test(value)) return value;
  return safeMediaUrl(value);
}

export function safeMediaUrl(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value, "https://invitation.invalid");
    if (url.protocol !== "https:") return null;
    if (url.hostname === "invitation.invalid") return value.startsWith("/") && !value.startsWith("//") && !/[\\\s]/.test(value) ? value : null;
    return url.href;
  } catch { return null; }
}

/** Only known map providers, never an arbitrary user-controlled destination. */
export function mapLinks(value: string | undefined, venue: string, address?: string) {
  const query = [venue, address && address !== venue ? address : ""].filter(Boolean).join(", ").trim();
  const fallback = query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : null;
  let href = fallback;
  if (value) {
    try {
      const url = new URL(value);
      const host = url.hostname.toLowerCase();
      if (url.protocol === "https:" && !url.username && !url.password && (
        host === "maps.app.goo.gl" || host === "maps.google.com" ||
        ((host === "google.com" || host === "www.google.com") && url.pathname.startsWith("/maps")) ||
        (host === "www.openstreetmap.org" && url.pathname.startsWith("/"))
      )) href = url.href;
    } catch { /* Fall back to a searched venue. */ }
  }
  // Embed a generated search only: never place an owner-supplied URL into an iframe.
  return { href, embed: query ? `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed` : null };
}

export function videoEmbed(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    const host = url.hostname.toLowerCase();
    let id: string | undefined;
    if (host === "youtu.be") id = url.pathname.slice(1).split("/")[0];
    else if (host === "youtube.com" || host === "www.youtube.com" || host === "m.youtube.com") {
      if (url.pathname === "/watch") id = url.searchParams.get("v") || undefined;
      else if (/^\/(embed|shorts)\//.test(url.pathname)) id = url.pathname.split("/")[2];
    }
    if (id && /^[a-zA-Z0-9_-]{11}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`;
    if (host === "vimeo.com" || host === "www.vimeo.com" || host === "player.vimeo.com") {
      const match = url.pathname.match(/^\/(?:video\/)?(\d+)(?:\/|$)/);
      if (match) return `https://player.vimeo.com/video/${match[1]}`;
    }
  } catch { /* Unsupported video links are not embedded. */ }
  return null;
}

/** Treat bare yyyy-mm-dd + HH:mm as local wall-clock time in the selected Indonesian zone. */
export function eventTimestamp(event: EventItem | undefined, timezone?: string): number | null {
  if (!event?.date) return null;
  const raw = event.date.trim();
  const dateOnly = raw.match(/^(\d{4}-\d{2}-\d{2})$/);
  const localDateTime = raw.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?$/);
  if (dateOnly || localDateTime) {
    const zone = timezone === "WITA" ? "+08:00" : timezone === "WIT" ? "+09:00" : "+07:00";
    const time = localDateTime?.[2] || (/^\d{2}:\d{2}$/.test(event.timeStart) ? event.timeStart : "00:00");
    const parsed = Date.parse(`${(dateOnly || localDateTime)![1]}T${time}:00${zone}`);
    return Number.isFinite(parsed) ? parsed : null;
  }
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

export function remainingTime(timestamp: number, now: number) {
  const seconds = Math.max(0, Math.floor((timestamp - now) / 1000));
  return [Math.floor(seconds / 86400), Math.floor(seconds % 86400 / 3600), Math.floor(seconds % 3600 / 60), seconds % 60];
}
