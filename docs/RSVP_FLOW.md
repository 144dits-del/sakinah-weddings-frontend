# Alur Konfirmasi Kehadiran (RSVP) & Doa Restu — SakinahWeb

Dokumen ini menjelaskan integrasi formulir RSVP ke template undangan pernikahan publik, pengikatan identitas tamu personal, dan sinkronisasi ke buku tamu admin.

---

## 1. Arsitektur Komponen RSVP

Komponen `src/components/sections/RSVPForm.tsx` mendukung dua skenario pemakaian:
1. **Akses Publik Anonim / Umum**:
   - Kolom nama dapat diedit bebas oleh pengunjung website.
   - Pilihan jumlah tamu standar (1-2 orang).
   - Ucapan doa restu langsung masuk ke list ucapan lokal.
2. **Akses Undangan Personal (`/invite/$token`)**:
   - Kolom nama dikunci otomatis sesuai nama tamu pada data undangan (`guestName`).
   - Pilihan jumlah tamu dibatasi oleh kuota alokasi (`guestQuota`).
   - Mengirim status RSVP langsung ke catatan tamu melalui fungsi `submitRSVP(guestToken, status, pax, note)`.

---

## 2. Kontrak Komponen & Integrasi TanStack Router

Definisi interface pada `src/components/sections/SectionProps.ts`:

```typescript
export interface SectionProps {
  data: InvitationData;
  variant?: string;
  guestName?: string;
  guestAddress?: string;
  guestToken?: string;
  guestQuota?: number;
}
```

Dalam route `/invite/$token` (`src/routes/invite.$token.tsx`):
```tsx
const match = findGuestByToken(token);
if (match) {
  return (
    <MobileFrame
      themeId={selectedTheme}
      weddingData={wedding}
      guestName={match.guest.name}
      guestAddress={match.guest.address}
      guestToken={match.guest.invitationToken}
      guestQuota={match.guest.quota}
    />
  );
}
```

---

## 3. Logika Sinkronisasi RSVP (`submitRSVP`)

Pada `src/features/guests/services/guestService.ts`:

```typescript
export function submitRSVP(
  token: string,
  status: RSVPStatus,
  pax: number,
  note?: string
): boolean {
  const match = findGuestByToken(token);
  if (!match) return false;

  const { guest, weddingId } = match;
  guest.rsvpStatus = status;
  // Batasi pax tidak melebihi kuota tamu
  guest.rsvpPax = status === "Hadir" ? Math.min(Math.max(1, pax), guest.quota) : 0;
  if (note) guest.rsvpNote = note;
  guest.rsvpUpdatedAt = new Date().toISOString();

  const allGuests = getWeddingGuests(weddingId);
  const index = allGuests.findIndex((g) => g.id === guest.id);
  if (index !== -1) {
    allGuests[index] = guest;
    saveWeddingGuests(weddingId, allGuests);
    return true;
  }
  return false;
}
```

---

## 4. Efek Konfirmasi RSVP pada Dashboard

Setelah tamu mengirimkan RSVP:
1. Status pada `GuestTable` berubah secara waktu nyata menjadi lencana warna:
   - **Hadir**: Warna hijau emerald dengan info jumlah orang (misal: "Hadir (2 Orang)").
   - **Tidak Hadir**: Warna abu-abu redup.
   - **Belum Pasti**: Warna kuning amber.
2. Kartu statistik ringkasan kehadiran (`AttendanceDashboard`) otomatis mengkalkulasi:
   - Total Tamu Terdaftar.
   - Total Estimasi Kehadiran (akumulasi pax tamu yang konfirmasi hadir).
   - Tamu Belum Merespon.
   - Tingkat Konfirmasi (% RSVP).
