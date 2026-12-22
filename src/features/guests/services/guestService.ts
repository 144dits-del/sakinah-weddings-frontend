import type {
  WeddingGuest,
  GuestCategory,
  RSVPStatus,
  CheckInStatus,
  GuestStats,
  CheckInVerificationResult,
  CheckInStaff,
} from "../types/guest.ts";

const GUESTS_STORAGE_PREFIX = "sakinah_guests_";
const STAFF_STORAGE_PREFIX = "sakinah_staff_";

function getStorageKey(weddingId: string): string {
  return `${GUESTS_STORAGE_PREFIX}${encodeURIComponent(weddingId || "default")}`;
}

/**
 * Normalize a scanned QR payload or manual entry (raw token, INV-code, or /invite/<token> URL).
 */
export function extractInvitationQuery(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return "";
  const inviteMatch = trimmed.match(/\/invite\/([^/?#]+)/i);
  if (inviteMatch?.[1]) {
    try {
      return decodeURIComponent(inviteMatch[1]);
    } catch {
      return inviteMatch[1];
    }
  }
  return trimmed;
}

export function generateSecureToken(): string {
  // Guest links must not be predictable; existing saved tokens remain unchanged.
  return `sec_${crypto.randomUUID().replace(/-/g, "")}`;
}

export function generateInvitationCode(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `INV-${num}`;
}

/**
 * Default seed guests matching user's recommended real-world demo scenario
 */
export function getDefaultSeedGuests(weddingId: string): WeddingGuest[] {
  const now = new Date();
  const pastCheckIn = new Date(now.getTime() - 1000 * 60 * 35).toISOString(); // 35 mins ago

  return [
    {
      id: "gst_demo_fadlan",
      weddingId,
      name: "Fadlan",
      slug: "fadlan",
      whatsapp: "81234567890",
      address: "Jakarta Selatan",
      category: "Sahabat",
      quota: 2,
      notes: "Meja VIP A2",
      invitationToken: "sec_fadlan_vip901",
      invitationCode: "INV-104928",
      invitationSent: true,
      rsvpStatus: "Hadir",
      rsvpAttendees: 2,
      rsvpMessage: "Barakallahu lakuma! InsyaAllah hadir bersama istri.",
      rsvpSubmittedAt: new Date(now.getTime() - 1000 * 60 * 60 * 24).toISOString(),
      checkInStatus: "Sudah Datang",
      checkInTime: pastCheckIn,
      checkInStaff: "Rian (Petugas Pintu A)",
      actualAttendees: 2,
      createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 72).toISOString(),
    },
    {
      id: "gst_demo_rizky",
      weddingId,
      name: "Rizky",
      slug: "rizky",
      whatsapp: "82198765432",
      address: "Bandung",
      category: "Teman",
      quota: 3,
      notes: "Teman Kuliah",
      invitationToken: "sec_rizky_col822",
      invitationCode: "INV-582910",
      invitationSent: true,
      rsvpStatus: "Hadir",
      rsvpAttendees: 3,
      rsvpMessage: "Selamat ya bro Radit & Sis Nurul! Mantap akhirnya sah!",
      rsvpSubmittedAt: new Date(now.getTime() - 1000 * 60 * 60 * 12).toISOString(),
      checkInStatus: "Belum Datang",
      createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 48).toISOString(),
    },
    {
      id: "gst_demo_dinda",
      weddingId,
      name: "Dinda",
      slug: "dinda",
      whatsapp: "85712345678",
      address: "Surabaya",
      category: "Rekan Kerja",
      quota: 1,
      notes: "Tim Marketing",
      invitationToken: "sec_dinda_off413",
      invitationCode: "INV-729104",
      invitationSent: true,
      rsvpStatus: "Tidak Hadir",
      rsvpAttendees: 0,
      rsvpMessage: "Maaf belum bisa hadir karena dinas luar kota. Sakinah mawaddah warahmah selalu!",
      rsvpSubmittedAt: new Date(now.getTime() - 1000 * 60 * 60 * 8).toISOString(),
      checkInStatus: "Belum Datang",
      createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 48).toISOString(),
    },
    {
      id: "gst_demo_farhan",
      weddingId,
      name: "Farhan",
      slug: "farhan",
      whatsapp: "87823456789",
      address: "Bogor",
      category: "Keluarga",
      quota: 2,
      notes: "Sepupu Mempelai Pria",
      invitationToken: "sec_farhan_fam324",
      invitationCode: "INV-940281",
      invitationSent: false,
      rsvpStatus: "Belum Konfirmasi",
      checkInStatus: "Belum Datang",
      createdAt: new Date(now.getTime() - 1000 * 60 * 60 * 24).toISOString(),
    },
  ];
}

export function getGuests(weddingId: string): WeddingGuest[] {
  if (typeof window === "undefined") return getDefaultSeedGuests(weddingId);
  try {
    const raw = localStorage.getItem(getStorageKey(weddingId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        // Ensure legacy records lacking `.slug` still resolve by generated slug without mutating during render.
        const resolved: WeddingGuest[] = [];
        for (const item of parsed) {
          if (item && !item.slug && typeof item.name === "string") {
            resolved.push({ ...item, slug: generateGuestSlug(item.name, resolved, item.id) });
          } else {
            resolved.push(item);
          }
        }
        return resolved;
      }
    }
    // If not found in storage, populate default seeds
    const seeds = getDefaultSeedGuests(weddingId);
    saveGuests(weddingId, seeds);
    return seeds;
  } catch {
    return getDefaultSeedGuests(weddingId);
  }
}

export function saveGuests(weddingId: string, guests: WeddingGuest[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(getStorageKey(weddingId), JSON.stringify(guests));
    window.dispatchEvent(new CustomEvent("sakinah_guests_updated", { detail: { weddingId } }));
  } catch (err) {
    console.error("Gagal menyimpan data tamu:", err);
  }
}

export function addGuest(
  weddingId: string,
  payload: {
    name: string;
    whatsapp: string;
    address?: string;
    category?: GuestCategory;
    quota?: number;
    notes?: string;
  }
): WeddingGuest {
  const current = getGuests(weddingId);
  const now = new Date().toISOString();
  const slug = generateGuestSlug(payload.name, current);

  const newGuest: WeddingGuest = {
    id: `gst_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    weddingId,
    name: payload.name.trim(),
    slug,
    whatsapp: payload.whatsapp.replace(/\D/g, ""),
    address: payload.address?.trim() || "",
    category: payload.category || "Teman",
    quota: Math.max(1, payload.quota || 1),
    notes: payload.notes?.trim() || "",
    invitationToken: generateSecureToken(),
    invitationCode: generateInvitationCode(),
    invitationSent: false,
    rsvpStatus: "Belum Konfirmasi",
    checkInStatus: "Belum Datang",
    createdAt: now,
  };

  const updated = [newGuest, ...current];
  saveGuests(weddingId, updated);
  return newGuest;
}

export function updateGuest(
  weddingId: string,
  guestId: string,
  updates: Partial<WeddingGuest>
): WeddingGuest | null {
  const current = getGuests(weddingId);
  let updatedGuest: WeddingGuest | null = null;

  const next = current.map((g) => {
    if (g.id === guestId) {
      updatedGuest = { ...g, ...updates, updatedAt: new Date().toISOString() };
      return updatedGuest;
    }
    return g;
  });

  if (updatedGuest) {
    saveGuests(weddingId, next);
  }
  return updatedGuest;
}

export function deleteGuest(weddingId: string, guestId: string): boolean {
  const current = getGuests(weddingId);
  const filtered = current.filter((g) => g.id !== guestId);
  if (filtered.length !== current.length) {
    saveGuests(weddingId, filtered);
    return true;
  }
  return false;
}

/**
 * Global guest lookup by invitation token across stored weddings
 */
export function findGuestByToken(token: string): { guest: WeddingGuest; weddingId: string } | null {
  const normalized = extractInvitationQuery(token || "");
  if (typeof window === "undefined" || !normalized) return null;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(GUESTS_STORAGE_PREFIX)) {
        const weddingId = decodeURIComponent(key.replace(GUESTS_STORAGE_PREFIX, ""));
        const raw = localStorage.getItem(key);
        if (raw) {
          const list: WeddingGuest[] = JSON.parse(raw);
          const found = list.find((g) => g.invitationToken === normalized);
          if (found) {
            return { guest: found, weddingId };
          }
        }
      }
    }
  } catch {}
  return null;
}

/**
 * Submit or update RSVP from guest invitation
 */
export function submitRSVP(
  token: string,
  status: RSVPStatus,
  attendeeCount: number,
  message: string
): WeddingGuest | null {
  const match = findGuestByToken(token);
  if (!match) return null;

  const { guest, weddingId } = match;
  // Allow any positive attendee count — petugas bisa konfirmasi lebih dari quota
  const safeCount = status === "Hadir" ? Math.max(1, attendeeCount) : 0;

  return updateGuest(weddingId, guest.id, {
    rsvpStatus: status,
    rsvpAttendees: safeCount,
    rsvpMessage: message.trim(),
    rsvpSubmittedAt: new Date().toISOString(),
  });
}

/**
 * QR Check-in verification and execution
 */
export function verifyAndCheckIn(
  weddingId: string,
  tokenOrCode: string,
  staffName = "Petugas Check-in",
  actualAttendeesCount?: number
): CheckInVerificationResult {
  if (!tokenOrCode || !tokenOrCode.trim()) {
    return {
      success: false,
      status: "INVALID_CODE",
      message: "Kode atau QR undangan kosong.",
    };
  }

  const query = extractInvitationQuery(tokenOrCode);
  if (!query) {
    return {
      success: false,
      status: "INVALID_CODE",
      message: "Kode atau QR undangan kosong.",
    };
  }
  const guests = getGuests(weddingId);

  // Match either by invitationToken, invitationCode, or guest ID
  const guest = guests.find(
    (g) =>
      g.invitationToken === query ||
      g.invitationCode.toUpperCase() === query.toUpperCase() ||
      g.id === query
  );

  if (!guest) {
    // Check if token belongs to another wedding
    const crossMatch = findGuestByToken(query);
    if (crossMatch && crossMatch.weddingId !== weddingId) {
      return {
        success: false,
        status: "WRONG_WEDDING",
        message: "Undangan tidak terdaftar pada acara pernikahan ini.",
      };
    }
    return {
      success: false,
      status: "INVALID_CODE",
      message: "QR Code atau Kode Undangan tidak valid atau tidak terdaftar.",
    };
  }

  // Check duplicate scan
  if (guest.checkInStatus === "Sudah Datang") {
    return {
      success: false,
      status: "ALREADY_CHECKED_IN",
      message: `Undangan ini sudah digunakan pada ${
        guest.checkInTime ? new Date(guest.checkInTime).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : "tadi"
      } oleh ${guest.checkInStaff || "Petugas"}.`,
      guest,
    };
  }

  // Calculate actual attendee count
  const actualCount =
    typeof actualAttendeesCount === "number" && actualAttendeesCount > 0
      ? actualAttendeesCount
      : guest.rsvpAttendees || guest.quota || 1;

  const updated = updateGuest(weddingId, guest.id, {
    checkInStatus: "Sudah Datang",
    checkInTime: new Date().toISOString(),
    checkInStaff: staffName,
    actualAttendees: actualCount,
  });

  return {
    success: true,
    status: "VALID",
    message: `Check-in berhasil! Selamat datang, ${guest.name}.`,
    guest: updated || guest,
  };
}

/**
 * Calculate attendance and RSVP metrics
 */
export function calculateGuestStats(weddingId: string): GuestStats {
  const guests = getGuests(weddingId);
  const totalGuests = guests.length;

  let invitationsSent = 0;
  let confirmedAttending = 0;
  let notAttending = 0;
  let pendingRSVP = 0;
  let checkedIn = 0;
  let notCheckedIn = 0;
  let totalActualAttendees = 0;

  for (const g of guests) {
    if (g.invitationSent) invitationsSent++;
    if (g.rsvpStatus === "Hadir") confirmedAttending++;
    else if (g.rsvpStatus === "Tidak Hadir") notAttending++;
    else pendingRSVP++;

    if (g.checkInStatus === "Sudah Datang") {
      checkedIn++;
      totalActualAttendees += g.actualAttendees || g.quota || 1;
    } else {
      notCheckedIn++;
    }
  }

  const attendanceRate = totalGuests > 0 ? Math.round((checkedIn / totalGuests) * 100) : 0;

  return {
    totalGuests,
    invitationsSent,
    confirmedAttending,
    notAttending,
    pendingRSVP,
    checkedIn,
    notCheckedIn,
    totalActualAttendees,
    attendanceRate,
  };
}

/**
 * Compose polite romantic WhatsApp invitation text
 */
export function generateWhatsAppInvitationText(
  guest: WeddingGuest,
  coupleNames: string,
  invitationUrl: string
): string {
  return `Assalamu’alaikum Warahmatullahi Wabarakatuh

Kepada Yth.
Bapak/Ibu/Saudara/i *${guest.name}*
${guest.address ? `di ${guest.address}\n` : ""}
Tanpa mengurangi rasa hormat, perkenankan kami mengundang Anda untuk menghadiri acara pernikahan kami:

*${coupleNames}*

Untuk informasi lengkap mengenai jadwal acara, lokasi, konfirmasi kehadiran (RSVP), serta QR Code tiket masuk Anda, silakan kunjungi tautan undangan personal berikut:

👉 ${invitationUrl}

Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.

Terima kasih.
Wassalamu’alaikum Warahmatullahi Wabarakatuh.`;
}

/**
 * Staff management
 */
export function getCheckInStaffList(weddingId: string): CheckInStaff[] {
  if (typeof window === "undefined") {
    return [
      { id: "stf_owner", name: "Pemilik Undangan (Owner)", role: "Wedding Owner", active: true },
      { id: "stf_1", name: "Rian (Pintu Utama)", role: "Check-in Staff", active: true },
      { id: "stf_2", name: "Siti (Pintu VIP)", role: "Check-in Staff", active: true },
    ];
  }
  try {
    const raw = localStorage.getItem(`${STAFF_STORAGE_PREFIX}${weddingId}`);
    if (raw) return JSON.parse(raw);
  } catch {}
  const defaults: CheckInStaff[] = [
    { id: "stf_owner", name: "Pemilik Undangan (Owner)", role: "Wedding Owner", active: true },
    { id: "stf_1", name: "Rian (Pintu Utama)", role: "Check-in Staff", active: true },
    { id: "stf_2", name: "Siti (Pintu VIP)", role: "Check-in Staff", active: true },
  ];
  saveCheckInStaffList(weddingId, defaults);
  return defaults;
}

export function saveCheckInStaffList(weddingId: string, staff: CheckInStaff[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(`${STAFF_STORAGE_PREFIX}${weddingId}`, JSON.stringify(staff));
  } catch {}
}

// ─── SLUG HELPERS ────────────────────────────────────────────────────────────

/**
 * Convert a guest name to a URL-safe slug.
 * "Budi Santoso" → "budi-santoso"
 * "Nurul Huda, S.Pd" → "nurul-huda-spd"
 */
export function nameToSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // strip diacritics
    .replace(/[^a-z0-9\s-]/g, "")   // remove non-alphanumeric
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/**
 * Generate a unique slug for a guest within a wedding's existing guest list.
 * Appends -2, -3, … if the base slug already exists.
 */
export function generateGuestSlug(name: string, existingGuests: WeddingGuest[], currentId?: string): string {
  const base = nameToSlug(name);
  const others = existingGuests.filter((g) => g.id !== currentId);
  const taken = new Set(others.map((g) => g.slug).filter(Boolean));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

/**
 * Find a guest by their slug within a wedding.
 */
export function findGuestBySlug(
  weddingId: string,
  slug: string
): WeddingGuest | null {
  if (!weddingId || !slug) return null;
  const guests = getGuests(weddingId);
  return guests.find((g) => g.slug === slug) ?? null;
}

/**
 * Cancel RSVP — resets status to "Belum Konfirmasi" so guest can re-submit.
 */
export function cancelRSVP(token: string): WeddingGuest | null {
  const match = findGuestByToken(token);
  if (!match) return null;
  return updateGuest(match.weddingId, match.guest.id, {
    rsvpStatus: "Belum Konfirmasi",
    rsvpAttendees: undefined,
    rsvpMessage: undefined,
    rsvpSubmittedAt: undefined,
  });
}
