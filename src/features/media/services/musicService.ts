import { canUseFeature, type PackageTier } from "../../packages/packagePermissions.ts";

export const DEFAULT_MUSIC = "Melodi Sakinah — Original";
export const BUILTIN_MUSIC = [
  "Tanpa Audio", DEFAULT_MUSIC, "Beautiful - Instrumental", "Call Of The Wild", "From This Moment On",
  "Maherzain - Barakallah Instrumental", "Our Wedding Day", "Romantic Piano and Orchestra",
] as const;

/** Music composed for this project. Legacy titles are retained as drafts, never presented as playable files. */
export const BUILTIN_AUDIO_URL = "/audio/melodi-sakinah-original.wav";
export function builtinAudioUrl(selection: MusicSelection): string | null {
  return selection.kind === "builtin" && selection.title === DEFAULT_MUSIC ? BUILTIN_AUDIO_URL : null;
}

export type MusicSelection =
  | { kind: "builtin"; title: typeof BUILTIN_MUSIC[number] }
  | { kind: "youtube"; url: string };

const key = (subdomain: string) => `sakinah_music_${encodeURIComponent(subdomain || "default")}`;
export const DEFAULT_MUSIC_SELECTION: MusicSelection = { kind: "builtin", title: DEFAULT_MUSIC };
const defaultSelection = (): MusicSelection => DEFAULT_MUSIC_SELECTION;

/** Only standard video/watch links are supported; this is an embed URL, never an audio stream. */
export function parseYouTubeVideoUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    const host = url.hostname.toLowerCase();
    let id: string | null = null;
    if (host === "youtu.be" && /^\/[\w-]{11}\/?$/.test(url.pathname)) id = url.pathname.split("/")[1];
    if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(host) && url.pathname === "/watch") id = url.searchParams.get("v");
    if (!id || !/^[\w-]{11}$/.test(id)) return null;
    return `https://www.youtube-nocookie.com/embed/${id}`;
  } catch { return null; }
}

export function getMusicSelection(subdomain: string): MusicSelection {
  try {
    if (typeof window === "undefined") return defaultSelection();
    const raw = localStorage.getItem(key(subdomain));
    if (raw) {
      const value = JSON.parse(raw);
      if (value.kind === "builtin" && BUILTIN_MUSIC.includes(value.title)) return value;
      if (value.kind === "youtube" && typeof value.url === "string" && parseYouTubeVideoUrl(value.url)) return value;
    }
    // Read legacy selection without deleting it; avoid showing another wedding's value as this one's.
    if (!subdomain) {
      const legacy = localStorage.getItem("sakinah_selected_music");
      if (legacy && BUILTIN_MUSIC.includes(legacy as typeof BUILTIN_MUSIC[number])) return { kind: "builtin", title: legacy as typeof BUILTIN_MUSIC[number] };
    }
  } catch { /* browser storage blocked */ }
  return defaultSelection();
}

export function saveMusicSelection(subdomain: string, value: MusicSelection): boolean {
  if (value.kind === "youtube" && !parseYouTubeVideoUrl(value.url)) return false;
  if (value.kind === "builtin" && !BUILTIN_MUSIC.includes(value.title)) return false;
  if (typeof window === "undefined") return false;
  try {
    localStorage.setItem(key(subdomain), JSON.stringify(value));
    window.dispatchEvent(new CustomEvent("sakinah_music_updated", { detail: { subdomain, selection: value } }));
    return true;
  } catch { return false; }
}

/** Downgrades hide unsupported choices without destroying the user's local draft. */
export function getEffectiveMusicSelection(subdomain: string, tier: PackageTier): MusicSelection {
  const saved = getMusicSelection(subdomain);
  return saved.kind === "youtube" && !canUseFeature(tier, "external_music") ? defaultSelection() : saved;
}
