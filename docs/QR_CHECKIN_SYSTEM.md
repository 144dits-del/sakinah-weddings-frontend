# Sistem Check-in & Scanner QR Code — SakinahWeb

Dokumen ini menguraikan arsitektur pemindai QR Code mandiri tanpa dependensi eksternal, validasi tiket resepsi, dan portal mobile petugas acara.

---

## 1. Zero-Dependency QR Code Generator

Komponen `src/features/guests/services/qrService.ts` menghasilkan SVG murni dan data URL PNG/SVG tanpa memerlukan library npm pihak ketiga (`qrcode` dsb.):

### Prinsip Kerja
1. **Mode Byte Encoding**: Mengubah string payload URL atau token menjadi urutan byte.
2. **Matrix Layout**:
   - 3 Finder Patterns berukuran 7x7 kotak di sudut kiri-atas, kanan-atas, dan kiri-bawah lengkap dengan separator 1-modul putih.
   - Alternating Timing Patterns vertikal & horizontal pada baris/kolom ke-6.
   - Modul gelap permanen (Dark Module).
3. **Data Grid & Pola Mask**: Memetakan byte data ke sisa sel grid dengan pola XOR mask standar untuk kestabilan visual.
4. **Output SVG Murni**: Menghasilkan elemen `<svg viewBox="...">` yang tajam pada semua resolusi layar serta dapat diunduh langsung sebagai `.svg` atau disalin.

---

## 2. Struktur Payload QR Code

Payload QR Code tamu berisi URL personal berformat:
```
https://subdomain.sakinahweb.id/invite/{secureGuestToken}
```
Contoh token:
```
sec_a8f9c1b3d2e4...
```

Petugas scanner dapat memproses dua jenis input:
1. **Pemindaian Kamera**: Membaca URL lengkap atau token langsung dari kode QR di ponsel tamu.
2. **Input Manual Barcode / Kode Undangan**: Petugas memasukkan kode singkat 6 karakter (misal: `INV-FADLAN-01` atau `INV-982134`) jika kamera mengalami kendala pencahayaan.

---

## 3. Logika Verifikasi Check-in (`checkInGuest`)

Alur verifikasi pada `src/features/guests/services/guestService.ts`:

```typescript
export function checkInGuest(
  weddingSubdomain: string,
  identifier: string, // Bisa berupa invitationToken (sec_...) atau invitationCode (INV-...)
  actualPax?: number,
  staffName: string = "Petugas Utama"
): CheckInVerificationResult {
  const guests = getWeddingGuests(weddingSubdomain);
  const cleanId = identifier.trim().toLowerCase();

  const guest = guests.find((g) => {
    return (
      g.invitationToken.toLowerCase() === cleanId ||
      g.invitationCode.toLowerCase() === cleanId ||
      g.id.toLowerCase() === cleanId
    );
  });

  if (!guest) {
    return {
      success: false,
      code: "NOT_FOUND",
      message: "Undangan tidak ditemukan. Mohon cek kembali QR code atau kode undangan.",
    };
  }

  // Deteksi Check-In Ganda (Anti-Fraud / Duplikasi)
  if (guest.checkInStatus === "Sudah Datang") {
    return {
      success: false,
      code: "ALREADY_CHECKED_IN",
      message: `Tamu ini SUDAH CHECK-IN pada ${guest.checkInTime ? new Date(guest.checkInTime).toLocaleTimeString("id-ID") : "sebelumnya"} oleh ${guest.checkedInByStaffName || "petugas"}.`,
      guest,
    };
  }

  // Tentukan pax aktual yang hadir (default: sesuai konfirmasi RSVP atau alokasi kuota)
  const confirmedPax = actualPax && actualPax > 0 
    ? actualPax 
    : (guest.rsvpPax && guest.rsvpPax > 0 ? guest.rsvpPax : guest.quota);

  // Perbarui record tamu
  guest.checkInStatus = "Sudah Datang";
  guest.checkInTime = new Date().toISOString();
  guest.actualPax = confirmedPax;
  guest.checkedInByStaffName = staffName;

  saveWeddingGuests(weddingSubdomain, guests);

  return {
    success: true,
    code: "SUCCESS",
    message: `Berhasil check-in untuk ${guest.name} (${confirmedPax} orang).`,
    guest,
  };
}
```

---

## 4. Portal Scanner Khusus Petugas HP (`/checkin`)

Untuk memastikan keamanan privasi pasangan mempelai dan kelancaran alur meja resepsi, SakinahWeb menyediakan route khusus:
```
Route: /checkin
URL: https://subdomain.sakinahweb.id/checkin
```

### Karakteristik Route `/checkin`:
- **Akses Terbatas (Restricted)**: Petugas hanya memiliki akses ke scanner QR dan rekap jumlah kedatangan. Petugas **tidak dapat** mengubah data rekening, cerita cinta, galeri foto, atau pengaturan domain pasangan.
- **Dukungan Multi-Petugas**: Beberapa penerima tamu dapat membuka route `/checkin` pada ponsel masing-masing secara bersamaan.
- **Nama Petugas Terdata**: Setiap check-in mencatat nama petugas yang bertugas di meja resepsi tersebut.
- **Pemindai Kamera dengan Fallback**: Menggunakan API `navigator.mediaDevices.getUserMedia` dengan fallback otomatis ke input cepat kode manual jika browser membatasi izin kamera.
- **Konfirmasi Jumlah Hadir**: Petugas dapat menyesuaikan jumlah tamu fisik yang sebenarnya hadir sebelum menekan tombol "Konfirmasi Masuk".
