import { availableTemplates } from "./active-theme.ts";

// Dummy data structures — siap diganti dengan API/Supabase nanti
export const templates: Template[] = [...availableTemplates];
// Legacy IDs are intentionally not presented; stored invitations are normalized on render.

export type Template = {
  id: string;
  name: string;
  thumbnail: string;
  type: "gratis" | "premium";
  popular?: boolean;
};

export type Transaction = {
  id: string;
  user: string;
  package: string;
  amount: number;
  status: "pending" | "success" | "failed";
  date: string;
};

export type Package = {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  features: string[];
  highlight?: boolean;
};

export type WeddingData = {
  subdomain: string;
  groom: { fullName: string; nickname: string; father: string; mother: string; photoUrl?: string };
  bride: { fullName: string; nickname: string; father: string; mother: string; photoUrl?: string };
  religion: string;
  timezone: string;
  mainEvent?: "akad" | "resepsi";
  akad: { date: string; start: string; end: string; venue: string; maps?: string };
  resepsi: { date: string; start: string; end: string; venue: string; maps?: string };
};

const retiredTemplates: Template[] = [
  { id: "t1", name: "Sakinah Classic", thumbnail: "🤍", type: "gratis", popular: true },
  { id: "t2", name: "Rose Gold", thumbnail: "🌹", type: "premium", popular: true },
  { id: "t3", name: "Mawaddah", thumbnail: "💛", type: "gratis" },
  { id: "t4", name: "Luxury Velvet", thumbnail: "✨", type: "premium" },
  { id: "t5", name: "Garden Bliss", thumbnail: "🌿", type: "premium", popular: true },
  { id: "t6", name: "Minimal Elegance", thumbnail: "🤎", type: "gratis" },
  { id: "t7", name: "Royal Gold", thumbnail: "👑", type: "premium" },
  { id: "t8", name: "Sweet Pastel", thumbnail: "🌸", type: "gratis" },
  { id: "t9", name: "Nikah Monochrome", thumbnail: "🖤", type: "premium", popular: true },
  { id: "t10", name: "Nikah Sakinah", thumbnail: "🦢", type: "premium", popular: true },
  { id: "t11", name: "Coba Buatkan", thumbnail: "💻", type: "premium", popular: true },
  { id: "t12", name: "Monochrome Scroll", thumbnail: "🖤", type: "premium", popular: true },
  { id: "t13", name: "Salma & Rizal Elegant", thumbnail: "👑", type: "premium", popular: true },
];

export const packages: Package[] = [
  { id: "p1", name: "Sakinah", price: 0, features: ["Draft lokal", "Satu desain undangan", "Pratinjau sakinah.studio/nama-kalian", "Bagikan tautan setelah publikasi", "Musik bawaan (jika tersedia)"] },
  { id: "p2", name: "Mawaddah", price: 89000, originalPrice: 100000, highlight: true, features: ["Akses fitur demo Mawaddah", "Satu desain undangan", "Cerita cinta", "Galeri foto tanpa batas (dibatasi kapasitas browser)", "Slide cover", "Kado digital"] },
  { id: "p3", name: "Warahmah", price: 199000, features: ["Akses fitur demo Warahmah", "Semua fitur Mawaddah", "RSVP & check-in lokal", "Galeri video", "Pratinjau video undangan"] },
];

export const transactions: Transaction[] = [
  { id: "TRX001", user: "adbi", package: "Mawaddah", amount: 89000, status: "success", date: "2026-05-28" },
  { id: "TRX002", user: "Dewi Lestari", package: "Warahmah", amount: 199000, status: "pending", date: "2026-05-29" },
  { id: "TRX003", user: "Budi Santoso", package: "Mawaddah", amount: 89000, status: "success", date: "2026-05-29" },
  { id: "TRX004", user: "Dewi Lestari", package: "Mawaddah", amount: 89000, status: "failed", date: "2026-05-30" },
  { id: "TRX005", user: "Andi Wijaya", package: "Warahmah", amount: 199000, status: "success", date: "2026-05-30" },
];

export const users = [
  { id: "u1", name: "adbi", email: "adbi@mail.com", package: "Mawaddah", joined: "2026-05-20" },
  { id: "u2", name: "Dewi Lestari", email: "dewi@mail.com", package: "Mawaddah", joined: "2026-05-22" },
  { id: "u3", name: "Budi Santoso", email: "budi@mail.com", package: "Sakinah", joined: "2026-05-25" },
  { id: "u4", name: "dits144 (Admin)", email: "dits144@gmail.com", package: "Warahmah", joined: "2026-06-01" },
];

export const adminStats = {
  totalUsers: 1248,
  activeWebsites: 892,
  pendingTransactions: 23,
  totalRevenue: 124500000,
};

export const dummyWedding: WeddingData = {
  subdomain: "di-ra",
  groom: { fullName: "adbi", nickname: "bibi", father: "adsa", mother: "rara" },
  bride: { fullName: "rara", nickname: "rarw", father: "rwqwq", mother: "rrwr" },
  religion: "Islam",
  timezone: "WIB",
  akad: { date: "2026-05-30", start: "14:30", end: "14:30", venue: "sda", maps: "" },
  resepsi: { date: "2026-05-31", start: "14:30", end: "14:30", venue: "21e21dsad", maps: "" },
};

// Empty draft for a new owner. Demo content must only appear in explicit demos.
export const emptyWedding: WeddingData = {
  subdomain: "",
  groom: { fullName: "", nickname: "", father: "", mother: "" },
  bride: { fullName: "", nickname: "", father: "", mother: "" },
  religion: "Islam",
  timezone: "WIB",
  akad: { date: "", start: "", end: "", venue: "", maps: "" },
  resepsi: { date: "", start: "", end: "", venue: "", maps: "" },
};

export const STORAGE_KEY = "sakinah_wedding_data";
export const PACKAGE_STORAGE_KEY = "sakinah_active_package";
const onboardingKey = (email: string) => `sakinah_onboarding_v1_${encodeURIComponent(email.trim().toLowerCase())}`;
const weddingKey = (email: string) => `${STORAGE_KEY}_${encodeURIComponent(email.trim().toLowerCase())}`;
const currentEmail = () => localStorage.getItem("sakinah_user_email")?.trim().toLowerCase() || "";

export const parseWedding = (saved: string | null): WeddingData | null => {
  if (!saved) return null;
  try {
    const parsed = JSON.parse(saved);
    if (!parsed || typeof parsed !== "object") return null;
    return {
      ...emptyWedding,
      ...parsed,
      groom: { ...emptyWedding.groom, ...parsed.groom },
      bride: { ...emptyWedding.bride, ...parsed.bride },
      akad: { ...emptyWedding.akad, ...parsed.akad },
      resepsi: { ...emptyWedding.resepsi, ...parsed.resepsi },
    };
  } catch {
    return null;
  }
};

export const getStoredWeddingData = (): WeddingData => {
  if (typeof window === "undefined") return emptyWedding;
  const email = currentEmail();
  if (email) {
    const userSpecific = parseWedding(localStorage.getItem(weddingKey(email)));
    if (userSpecific && (userSpecific.groom.fullName || userSpecific.bride.fullName)) return userSpecific;
    const progressRaw = localStorage.getItem(onboardingKey(email));
    if (progressRaw) {
      try {
        const progress = JSON.parse(progressRaw);
        const draft = parseWedding(JSON.stringify(progress.weddingData));
        if (draft && (draft.groom.fullName || draft.bride.fullName)) return draft;
      } catch {}
    }
  }
  // Never expose an unowned global record, including after sign-out.
  return emptyWedding;
};

// Local preview only: public multi-device invitations need server persistence.
export const getWeddingBySubdomain = (subdomain: string): WeddingData | null => {
  if (typeof window === "undefined" || !subdomain) return null;
  const scoped = parseWedding(localStorage.getItem(`${STORAGE_KEY}_${subdomain}`));
  if (scoped?.subdomain === subdomain) return scoped;
  const current = parseWedding(localStorage.getItem(STORAGE_KEY));
  return current?.subdomain === subdomain ? current : null;
};

export const setStoredWeddingData = (data: WeddingData) => {
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    const email = currentEmail();
    if (email) localStorage.setItem(weddingKey(email), JSON.stringify(data));
    if (data.subdomain) localStorage.setItem(`${STORAGE_KEY}_${data.subdomain}`, JSON.stringify(data));
  }
};

export const getStoredPackage = (): string => {
  // No payment-verification backend exists. A browser-selected package or local
  // pending order is never proof of premium entitlement.
  return "Sakinah";
};

export const setStoredPackage = (pkg: string) => {
  if (typeof window !== "undefined") {
    localStorage.setItem(PACKAGE_STORAGE_KEY, pkg);
    const email = currentEmail();
    if (email) localStorage.setItem(`${PACKAGE_STORAGE_KEY}_${encodeURIComponent(email)}`, pkg);
  }
};

export const formatRupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");
