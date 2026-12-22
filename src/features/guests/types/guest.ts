export type GuestCategory =
  | "Keluarga"
  | "Sahabat"
  | "Teman"
  | "Rekan Kerja"
  | "Lainnya";

export type RSVPStatus =
  | "Belum Konfirmasi"
  | "Hadir"
  | "Tidak Hadir"
  | "Belum Pasti";

export type CheckInStatus = "Belum Datang" | "Sudah Datang";

export interface WeddingGuest {
  id: string;
  weddingId: string; // wedding subdomain / identifier
  name: string;
  slug?: string;     // URL-safe slug, e.g. "budi-santoso" or "budi-santoso-2"
  whatsapp: string;
  address?: string;
  category: GuestCategory;
  quota: number; // default 1 or 2
  notes?: string;
  invitationToken: string; // secure token e.g. "tok_8f92a10b..."
  invitationCode: string; // short human code e.g. "INV-482019"
  invitationSent?: boolean;
  rsvpStatus: RSVPStatus;
  rsvpAttendees?: number;
  rsvpMessage?: string;
  rsvpSubmittedAt?: string;
  checkInStatus: CheckInStatus;
  checkInTime?: string;
  checkInStaff?: string;
  actualAttendees?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface GuestStats {
  totalGuests: number;
  invitationsSent: number;
  confirmedAttending: number;
  notAttending: number;
  pendingRSVP: number;
  checkedIn: number;
  notCheckedIn: number;
  totalActualAttendees: number;
  attendanceRate: number; // percentage
}

export interface CheckInVerificationResult {
  success: boolean;
  status:
    | "VALID"
    | "ALREADY_CHECKED_IN"
    | "INVALID_CODE"
    | "WRONG_WEDDING"
    | "CANCELLED";
  message: string;
  guest?: WeddingGuest;
}

export interface CheckInStaff {
  id: string;
  name: string;
  role: "Wedding Owner" | "Check-in Staff";
  active: boolean;
}
