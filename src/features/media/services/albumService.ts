/**
 * Photo Album Service
 * Manages wedding photo albums, photos with captions, order, and package constraints.
 */

import { getEffectivePackage } from "../../packages/packagePermissions.ts";

export interface AlbumPhoto {
  id: string;
  url: string;
  caption?: string;
  order: number;
  createdAt: string;
}

export interface WeddingAlbum {
  id: string;
  name: string;
  coverPhotoUrl?: string;
  isDefault?: boolean;
  photos: AlbumPhoto[];
}

const DEFAULT_ALBUMS: WeddingAlbum[] = [
  {
    id: "alb_prewedding",
    name: "Prewedding",
    isDefault: true,
    photos: [],
  },
  {
    id: "alb_akad",
    name: "Akad Nikah",
    photos: [],
  },
  {
    id: "alb_resepsi",
    name: "Resepsi Pernikahan",
    photos: [],
  },
];

const ALBUM_STORAGE_PREFIX = "sakinah_albums_";

function getStorageKey(weddingSubdomain: string): string {
  return `${ALBUM_STORAGE_PREFIX}${encodeURIComponent(weddingSubdomain || "default")}`;
}

export function getWeddingAlbums(weddingSubdomain: string): WeddingAlbum[] {
  if (typeof window === "undefined") return DEFAULT_ALBUMS.map(album => ({ ...album, photos: [] }));
  try {
    const raw = localStorage.getItem(getStorageKey(weddingSubdomain));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {}
  return DEFAULT_ALBUMS.map(album => ({ ...album, photos: [] }));
}

/** Browser-only draft storage. False means the UI must not claim a successful save. */
export function saveWeddingAlbums(weddingSubdomain: string, albums: WeddingAlbum[]): boolean {
  if (typeof window === "undefined") return false;
  try {
    localStorage.setItem(getStorageKey(weddingSubdomain), JSON.stringify(albums));
    window.dispatchEvent(new CustomEvent("sakinah_albums_updated", { detail: { albums } }));
    return true;
  } catch (err) {
    console.error("Gagal menyimpan album pernikahan", err);
    return false;
  }
}

export function validateAlbumUpload(
  files: Array<Pick<File, "name" | "type" | "size">>,
  existingCount: number,
  tier: "Sakinah" | "Mawaddah" | "Warahmah"
): string | null {
  if (tier === "Sakinah" && existingCount + files.length > 10) {
    return `Paket Sakinah dibatasi maksimal 10 foto. Sisa slot: ${Math.max(0, 10 - existingCount)} foto.`;
  }
  for (const file of files) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      return `Format ${file.name} harus JPG, PNG, atau WebP.`;
    }
    if (file.size > 5 * 1024 * 1024) return `Ukuran ${file.name} maksimal 5 MB.`;
  }
  return null;
}

export function getTotalPhotoCount(albums: WeddingAlbum[]): number {
  return albums.reduce((acc, alb) => acc + (alb.photos?.length || 0), 0);
}

export function getAllPhotosFlat(weddingSubdomain: string): Array<{ url: string; caption?: string }> {
  const albums = getWeddingAlbums(weddingSubdomain);
  const result: Array<{ url: string; caption?: string }> = [];
  albums.forEach((alb) => {
    alb.photos.forEach((p) => {
      if (p.url) {
        result.push({ url: p.url, caption: p.caption || alb.name });
      }
    });
  });
  return result;
}

export function getMaxPhotosForCurrentPackage(): number {
  const pkg = getEffectivePackage();
  if (pkg === "Sakinah") return 10;
  return Infinity;
}
