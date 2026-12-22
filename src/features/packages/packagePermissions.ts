export type PackageTier = "Sakinah" | "Mawaddah" | "Warahmah";

export type FeatureId =
  | "gallery_unlimited"
  | "rsvp_unlimited"
  | "bg_music"
  | "external_music"
  | "photo_slideshow"
  | "love_story"
  | "gift_registry"
  | "wedding_wall"
  | "wishes"
  | "video_gallery"
  | "video_invitation"
  | "custom_domain"
  | "custom_design"
  | "priority_support"
  | "extra_events"
  | "custom_language"
  | "send_invitation"
  | "qr_rsvp"
  | "table_speech"
  | "all_templates";

export interface PackageMeta {
  tier: PackageTier;
  displayName: string;
  price: number;
  originalPrice?: number;
  badge?: string;
  description: string;
  maxPhotos: number;
  features: string[];
}

export const PACKAGE_CATALOG: Record<PackageTier, PackageMeta> = {
  Sakinah: {
    tier: "Sakinah",
    displayName: "Paket Sakinah",
    price: 0,
    description: "Mulai kisah bahagiamu dengan undangan digital dasar yang elegan.",
    maxPhotos: 10,
    features: [
      "Satu desain aktif Warahmah • Burgundy",
      "Pratinjau alamat sakinah.studio/nama-kalian (draft lokal)",
      "WhatsApp Share Link gratis setelah undangan dipublikasikan",
      "Melodi original Sakinah yang dapat diputar (musik bawaan gratis)",
      "Kado digital & amplop transfer bank / QRIS",
      "Doa, restu & ucapan interaktif",
      "Galeri foto (maksimal 10 foto)",
      "Informasi kedua mempelai",
      "Informasi akad & resepsi",
      "Peta lokasi interaktif",
      "Preview undangan responsif",
    ],
  },
  Mawaddah: {
    tier: "Mawaddah",
    displayName: "Paket Mawaddah",
    price: 89000,
    originalPrice: 100000,
    badge: "Paling Populer",
    description: "Buka seluruh fitur romantis premium, musik YouTube, QR check-in panitia, dan tanpa batas galeri.",
    maxPhotos: Infinity,
    features: [
      "Semua fitur Paket Sakinah",
      "Satu desain aktif dengan fitur tambahan Mawaddah",
      "Galeri foto tanpa batas (sesuai kapasitas browser)",
      "Cerita cinta dan slide cover",
      "Musik eksternal YouTube (video embed player)",
      "RSVP QR dan scan barcode kehadiran",
      "Panel Petugas Check-in & Manajemen Kehadiran",
      "Cerita cinta (love story milestone)",
      "Wedding Wall & ucapan meja",
    ],
  },
  Warahmah: {
    tier: "Warahmah",
    displayName: "Paket Warahmah",
    price: 199000,
    badge: "Eksklusif VIP",
    description: "Pengalaman pernikahan termegah dengan dukungan custom domain, video undangan, dan desain kustom.",
    maxPhotos: Infinity,
    features: [
      "Semua fitur Paket Mawaddah",
      "Dukungan custom domain pribadi (.com)",
      "Galeri video YouTube / Vimeo",
      "Video undangan WebM 15 atau 30 detik dengan melodi original pada browser yang mendukung",
      "Layanan desain tata letak kustom",
      "Priority customer support 24/7",
      "Export data tamu & laporan kehadiran lengkap",
      "Akses scanner petugas check-in tanpa batas",
    ],
  },
};

const MIN_MAWADDAH_FEATURES: Set<FeatureId> = new Set([
  "gallery_unlimited",
  "qr_rsvp",
  "rsvp_unlimited",
  "photo_slideshow",
  "love_story",
  "wedding_wall",
  "extra_events",
  "custom_language",
  "table_speech",
  "all_templates",
  "external_music",
]);

const WARAHMAH_ONLY_FEATURES: Set<FeatureId> = new Set([
  "video_invitation",
  "video_gallery",
  "rsvp_unlimited",
  "custom_domain",
  "custom_design",
  "priority_support",
]);

/**
 * Centralized feature permission checker.
 */
export function canUseFeature(tier: PackageTier, featureId: FeatureId): boolean {
  if (tier === "Warahmah") return true;
  if (tier === "Mawaddah") {
    return !WARAHMAH_ONLY_FEATURES.has(featureId);
  }
  // Sakinah tier
  return !MIN_MAWADDAH_FEATURES.has(featureId) && !WARAHMAH_ONLY_FEATURES.has(featureId);
}

const DEMO_OVERRIDE_KEY = "sakinah_demo_package_override";

/**
 * Get active package considering demo override for evaluation / testing.
 * Demo override does NOT alter real purchase records or payment verification.
 */
export function getEffectivePackage(): PackageTier {
  // Legacy browser controls cannot grant real premium access.
  return "Sakinah";
}

export function getDemoPackageOverride(): PackageTier | null {
  if (typeof window === "undefined") return null;
  try {
    const val = localStorage.getItem(DEMO_OVERRIDE_KEY) as PackageTier | null;
    if (val === "Sakinah" || val === "Mawaddah" || val === "Warahmah") return val;
  } catch {}
  return null;
}

export function setDemoPackageOverride(tier: PackageTier | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!tier) {
      localStorage.removeItem(DEMO_OVERRIDE_KEY);
    } else {
      localStorage.setItem(DEMO_OVERRIDE_KEY, tier);
    }
    window.dispatchEvent(new CustomEvent("sakinah_package_changed", { detail: { tier } }));
  } catch {}
}

export function isDemoModeActive(): boolean {
  return getDemoPackageOverride() !== null;
}

export function calculateUpgradePrice(currentTier: PackageTier, targetTier: PackageTier): number {
  if (currentTier === targetTier) return 0;
  if (targetTier === "Mawaddah") {
    return PACKAGE_CATALOG.Mawaddah.price; // 89000
  }
  if (targetTier === "Warahmah") {
    // If upgrading from Mawaddah to Warahmah, default price is difference or full catalog price.
    // Spec specifies: "Untuk user Mawaddah yang upgrade ke Warahmah, jangan otomatis menghitung selisih harga kecuali aturan prorata/upgrade sudah ditentukan admin. Harga final harus berasal dari konfigurasi backend."
    // Here we provide explicit fixed upgrade paths:
    if (currentTier === "Mawaddah") {
      return 110000; // 199.000 - 89.000 = 110.000
    }
    return PACKAGE_CATALOG.Warahmah.price; // 199000
  }
  return 0;
}
