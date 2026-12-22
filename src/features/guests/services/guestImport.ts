import type { GuestCategory, WeddingGuest } from "../types/guest.ts";
import { generateInvitationCode, generateSecureToken, getGuests, saveGuests } from "./guestService.ts";

export interface GuestImportRow {
  name: string;
  whatsapp?: string;
  address?: string;
  quota?: number;
}

export interface GuestImportResult {
  added: number;
  skipped: number;
  guests: WeddingGuest[];
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_ROWS = 2000;
const normalizeHeader = (value: string) => value.toLowerCase().trim().replace(/[\s_-]+/g, "");
const cellText = (value: unknown): string => {
  if (value == null) return "";
  if (typeof value === "object") {
    if ("text" in value && typeof value.text === "string") return value.text.trim();
    if ("richText" in value && Array.isArray(value.richText)) return value.richText.map((part: { text?: string }) => part.text || "").join("").trim();
  }
  return String(value).trim();
};

/** Read the first worksheet only; do not upload or execute spreadsheet formulas. */
export async function parseGuestExcel(file: File): Promise<GuestImportRow[]> {
  if (!/\.xlsx$/i.test(file.name)) throw new Error("Gunakan file Excel .xlsx (bukan .xls). ");
  if (file.size > MAX_FILE_BYTES) throw new Error("File maksimal 5 MB.");
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await file.arrayBuffer());
  const sheet = workbook.worksheets[0];
  if (!sheet || sheet.rowCount < 2) throw new Error("Excel harus memiliki header dan minimal satu baris tamu.");
  if (sheet.rowCount > MAX_ROWS + 1) throw new Error(`Maksimal ${MAX_ROWS} baris tamu per impor.`);
  const header = sheet.getRow(1).values as unknown[];
  const column = (aliases: string[]) => header.findIndex((value) => aliases.includes(normalizeHeader(cellText(value))));
  const nameColumn = column(["nama", "namatamu", "name"]);
  const phoneColumn = column(["whatsapp", "wa", "nomorwa", "nomorwhatsapp", "phone"]);
  const addressColumn = column(["alamat", "address", "kota"]);
  const quotaColumn = column(["kuota", "jumlah", "quota"]);
  if (nameColumn < 1) throw new Error("Kolom 'Nama' wajib ada di baris pertama.");
  const rows: GuestImportRow[] = [];
  for (let i = 2; i <= sheet.rowCount; i++) {
    const row = sheet.getRow(i);
    const name = cellText(row.getCell(nameColumn).value);
    if (!name) continue;
    if (name.length > 120) throw new Error(`Baris ${i}: nama maksimal 120 karakter.`);
    const rawQuota = quotaColumn > 0 ? cellText(row.getCell(quotaColumn).value) : "";
    const quota = rawQuota ? Number(rawQuota) : 1;
    if (!Number.isInteger(quota) || quota < 1 || quota > 20) throw new Error(`Baris ${i}: kuota harus 1–20.`);
    const whatsapp = phoneColumn > 0 ? cellText(row.getCell(phoneColumn).value).replace(/\D/g, "") : "";
    const address = addressColumn > 0 ? cellText(row.getCell(addressColumn).value) : "";
    if (address.length > 150) throw new Error(`Baris ${i}: alamat maksimal 150 karakter.`);
    rows.push({ name, whatsapp, address, quota });
  }
  if (!rows.length) throw new Error("Tidak ditemukan nama tamu yang bisa diimpor.");
  return rows;
}

/** One local write per batch. Repeated name+address is skipped, existing tokens stay intact. */
export function importGuestRows(weddingId: string, rows: GuestImportRow[]): GuestImportResult {
  if (!weddingId.trim()) throw new Error("Simpan subdomain undangan terlebih dahulu.");
  const existing = getGuests(weddingId);
  const keys = new Set(existing.map((guest) => `${guest.name.trim().toLocaleLowerCase("id-ID")}\u0000${(guest.address || "").trim().toLocaleLowerCase("id-ID")}`));
  const guests: WeddingGuest[] = [];
  let skipped = 0;
  for (const row of rows) {
    const name = row.name.trim();
    const address = row.address?.trim() || "";
    if (!name || name.length > 120 || address.length > 150) { skipped++; continue; }
    const key = `${name.toLocaleLowerCase("id-ID")}\u0000${address.toLocaleLowerCase("id-ID")}`;
    if (keys.has(key)) { skipped++; continue; }
    keys.add(key);
    guests.push({
      id: `gst_${crypto.randomUUID()}`,
      weddingId, name, address,
      whatsapp: (row.whatsapp || "").replace(/\D/g, ""),
      category: "Teman" as GuestCategory,
      quota: Math.max(1, Math.min(20, row.quota || 1)), notes: "",
      invitationToken: generateSecureToken(), invitationCode: generateInvitationCode(),
      invitationSent: false, rsvpStatus: "Belum Konfirmasi", checkInStatus: "Belum Datang",
      createdAt: new Date().toISOString(),
    });
  }
  if (guests.length) saveGuests(weddingId, [...guests, ...existing]);
  return { added: guests.length, skipped, guests };
}

export function guestLink(origin: string, guest: WeddingGuest): string {
  return `${origin.replace(/\/$/, "")}/invite/${encodeURIComponent(guest.invitationToken)}`;
}

export function exportGuestLinksCsv(guests: WeddingGuest[], origin: string): string {
  const quote = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const safe = (value: string) => /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return "\uFEFFNama,WhatsApp,Alamat,Link Undangan\r\n" + guests.map((guest) => [guest.name, guest.whatsapp, guest.address || "", guestLink(origin, guest)].map((field) => quote(safe(field))).join(",")).join("\r\n");
}
