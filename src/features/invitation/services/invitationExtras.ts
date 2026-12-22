// Browser-local draft only. Shared contract for dashboard editors and invitation preview.
export interface StoryEntry { date: string; title: string; description: string }
export interface GiftBank { bankName: string; accountNumber: string; accountHolder: string }
export interface InvitationExtras {
  story: StoryEntry[];
  slides: string[]; // image data URLs
  videos: string[]; // canonical HTTPS YouTube/Vimeo URLs
  gift: { enabled: boolean; banks: GiftBank[]; instructions: string; qrisImage?: string };
  music?: string;
}

export const emptyInvitationExtras = (): InvitationExtras => ({
  story: [], slides: [], videos: [], gift: { enabled: false, banks: [], instructions: "" },
});
export const invitationExtrasKey = (email: string) => `sakinah_invitation_extras_${encodeURIComponent(email.trim().toLowerCase())}`;

export function loadInvitationExtras(email: string): InvitationExtras {
  if (!email || typeof localStorage === "undefined") return emptyInvitationExtras();
  try {
    const raw = localStorage.getItem(invitationExtrasKey(email));
    if (!raw) return emptyInvitationExtras();
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return emptyInvitationExtras();
    const obj = value as Partial<InvitationExtras>;
    const gift = obj.gift;
    return {
      story: Array.isArray(obj.story) ? obj.story.filter((x): x is StoryEntry => !!x && typeof x.date === "string" && typeof x.title === "string" && typeof x.description === "string") : [],
      slides: Array.isArray(obj.slides) ? obj.slides.filter((x): x is string => typeof x === "string" && /^data:image\/(jpeg|png|webp);base64,/i.test(x)) : [],
      videos: Array.isArray(obj.videos) ? obj.videos.filter((x): x is string => typeof x === "string" && !!videoEmbedUrl(x)) : [],
      gift: {
        enabled: gift?.enabled === true,
        banks: Array.isArray(gift?.banks) ? gift.banks.filter((b): b is GiftBank => !!b && typeof b.bankName === "string" && typeof b.accountNumber === "string" && typeof b.accountHolder === "string") : [],
        instructions: typeof gift?.instructions === "string" ? gift.instructions : "",
        ...(typeof gift?.qrisImage === "string" && /^data:image\/(jpeg|png|webp);base64,/i.test(gift.qrisImage) ? { qrisImage: gift.qrisImage } : {}),
      },
      ...(typeof obj.music === "string" ? { music: obj.music } : {}),
    };
  } catch { return emptyInvitationExtras(); }
}

// Throws on quota/security failure: callers must not report success or mutate UI state.
export function saveInvitationExtras(email: string, data: InvitationExtras): void {
  if (!email || typeof localStorage === "undefined") throw new Error("Akun tidak tersedia.");
  localStorage.setItem(invitationExtrasKey(email), JSON.stringify(data));
  window.dispatchEvent(new CustomEvent("sakinah_invitation_extras_changed", { detail: { email } }));
}

export function videoEmbedUrl(input: string): string | null {
  try {
    const url = new URL(input.trim());
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    const host = url.hostname.toLowerCase();
    if (host === "youtu.be" && /^\/[\w-]{11}\/?$/.test(url.pathname)) return `https://www.youtube-nocookie.com/embed/${url.pathname.slice(1, 12)}`;
    if (["youtube.com", "www.youtube.com", "m.youtube.com", "www.youtube-nocookie.com"].includes(host)) {
      const id = url.pathname === "/watch" ? url.searchParams.get("v") : url.pathname.match(/^\/(?:shorts|embed)\/([\w-]{11})\/?$/)?.[1];
      return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(host)) {
      const id = url.pathname.match(/^\/(?:video\/)?(\d+)\/?$/)?.[1];
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
  } catch { /* invalid URL */ }
  return null;
}
