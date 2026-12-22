# Sistem Manajemen Tamu Undangan — SakinahWeb

Dokumen ini menjelaskan arsitektur, siklus hidup, dan spesifikasi fungsional sistem manajemen tamu undangan pernikahan di SakinahWeb.

---

## 1. Ikhtisar Alur Tamu

SakinahWeb menerapkan alur undangan pernikahan modern:
```
[Admin / Pemilik Undangan] 
        ↓ Tambah Tamu (Nama, Kategori, WhatsApp, Kuota Pax)
[Sistem SakinahWeb] 
        ↓ Generate Unique Token (sec_...) & Short Invitation Code (INV-XXXXXX)
        ↓ Generate QR Code Pass (Zero-Dependency SVG)
[Undangan WhatsApp] 
        ↓ Tautan Personal: https://subdomain.sakinahweb.id/invite/{token}
[Tamu Mengakses Undangan]
        ↓ Melihat nama personal pada sampul
        ↓ Mengisi RSVP (Hadir / Tidak Hadir / Belum Pasti + Jumlah Hadir)
        ↓ Mengakses Tiket QR Code Pass
[Hari Pernikahan di Venue]
        ↓ Tamu menunjukkan QR Code atau Kode Undangan
[Petugas Check-in (Mobile Scanner)]
        ↓ Scan QR Code via kamera ponsel atau input kode manual
        ↓ Sistem memvalidasi token, kuota, dan status duplikasi
        ↓ Petugas konfirmasi kedatangan aktual
[Dashboard Kehadiran Waktu Nyata]
        ↓ Statistik kedatangan, rasio kehadiran, & riwayat check-in terdata otomatis
```

---

## 2. Struktur Data Tamu (`WeddingGuest`)

Definisi TypeScript pada `src/features/guests/types/guest.ts`:

```typescript
export type GuestCategory = 
  | "Keluarga Inti" 
  | "Keluarga Besar" 
  | "Sahabat" 
  | "VIP" 
  | "Rekan Kerja" 
  | "Umum";

export type RSVPStatus = "Hadir" | "Tidak Hadir" | "Belum Pasti";
export type CheckInStatus = "Sudah Datang" | "Belum Datang";

export interface WeddingGuest {
  id: string;                    // UUID
  weddingId: string;             // Subdomain pasangan
  name: string;                  // Nama lengkap tamu
  category: GuestCategory;       // Klasifikasi relasi
  phone?: string;                // Nomor kontak WhatsApp (format: 08xxx / +62xxx)
  address?: string;              // Kota asal / instansi
  quota: number;                 // Alokasi jatah tamu yang diizinkan (default: 2)
  actualPax?: number;            // Jumlah tamu aktual yang hadir saat scan
  rsvpStatus: RSVPStatus;        // Status konfirmasi RSVP
  rsvpPax?: number;              // Jumlah orang yang dikonfirmasi hadir via form
  rsvpNote?: string;             // Pesan doa restu dari form RSVP
  rsvpUpdatedAt?: string;        // Timestamp ISO 8601 konfirmasi RSVP
  checkInStatus: CheckInStatus;  // Status kehadiran fisik di resepsi
  checkInTime?: string;          // Timestamp ISO 8601 kedatangan di venue
  checkedInByStaffId?: string;   // ID petugas yang memindai QR Code
  checkedInByStaffName?: string; // Nama petugas check-in
  invitationCode: string;        // Kode pendek untuk pencarian manual: INV-XXXXXX
  invitationToken: string;       // Token acak aman (sec_...) untuk URL personal
  createdAt: string;
  updatedAt: string;
}
```

---

## 3. Batasan Kuota Berdasarkan Paket (`Package Gating`)

Pengelolaan tamu diatur oleh sistem hak akses terpusat `canUseFeature`:
- **Paket Sakinah (Gratis)**: Maksimal **50 Tamu Undangan**.
- **Paket Mawaddah**: **Tamu Tanpa Batas** (Unlimited).
- **Paket Warahmah**: **Tamu Tanpa Batas** (Unlimited) + Multi-petugas scanner.

Jika pengguna paket Sakinah mencapai 50 tamu, tombol penambahan tamu akan menampilkan peringatan kuota dan menawarkan upgrade ke paket Mawaddah melalui `PackageUpgradeModal`.

---

## 4. Tautan WhatsApp Otomatis

Setiap tamu dilengkapi generator tautan WhatsApp instan dengan template pesan santun dan personal:

```typescript
export function generateWhatsAppShareUrl(guest: WeddingGuest, coupleNames: string): string {
  const baseDomain = window.location.origin;
  const inviteUrl = `${baseDomain}/invite/${guest.invitationToken}`;
  const text = 
`Assalamu'alaikum Wr. Wb.
Yth. ${guest.name},

Tanpa mengurangi rasa hormat, perkenankan kami mengundang Bapak/Ibu/Saudara/i ke acara pernikahan kami:
*${coupleNames}*

Detail undangan & tiket masuk digital Anda dapat diakses melalui tautan berikut:
${inviteUrl}

Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.

Wassalamu'alaikum Wr. Wb.`;

  const phone = guest.phone ? guest.phone.replace(/[^0-9]/g, "") : "";
  return phone 
    ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
}
```

---

## 5. 4 Data Tamu Bawaan Skenario Pengujian

Untuk memfasilitasi pengujian langsung dan demonstrasi, sistem menyediakan 4 data tamu acuan awal:
1. **Fadlan** (`INV-FADLAN-01`): Kuota 2 pax, RSVP: **Hadir** (2 pax), Check-in: **Sudah datang** (diterima oleh Kak Sarah).
2. **Rizky** (`INV-RIZKY-02`): Kuota 3 pax, RSVP: **Hadir** (3 pax), Check-in: **Belum datang**.
3. **Dinda** (`INV-DINDA-03`): Kuota 1 pax, RSVP: **Tidak hadir**, Check-in: **Belum datang**.
4. **Farhan** (`INV-FARHAN-04`): Kuota 2 pax, RSVP: **Belum konfirmasi**, Check-in: **Belum datang**.
