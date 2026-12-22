# Manajemen Album Foto & Penyimpanan Media — SakinahWeb

Dokumen ini menjelaskan alur upload, crop foto mempelai, kompresi gambar, dan manajemen album foto berkuota di SakinahWeb.

---

## 1. Penyimpanan Demo Lokal (`mediaStorage.ts`)

Untuk mengatasi keterbatasan `localStorage` (maksimal 5 MB) dan menghindari hilangnya URL blob sementara setelah halaman dimuat ulang (refresh), SakinahWeb menggunakan **IndexedDB** dengan fallback aman ke `localStorage`:

- **Database Name**: `sakinah_media_db`
- **Object Store**: `photos` (key-value store)
- **Kompresi Canvas Otomatis**:
  - Foto dikompresi ke format WebP / JPEG dengan lebar maksimal 1280 piksel dan kualitas 0.82.
  - Mengurangi ukuran file dari 5 MB menjadi sekitar 100-300 KB tanpa kehilangan detail estetika.

### API `mediaStorage`:
```typescript
import { savePhotoToStorage, getPhotoFromStorage, deletePhotoFromStorage } from "@/features/media/services/mediaStorage";

// Simpan foto persisten
await savePhotoToStorage("groom_photo_mywedding", dataUrl);

// Ambil foto
const url = await getPhotoFromStorage("groom_photo_mywedding");

// Hapus foto
await deletePhotoFromStorage("groom_photo_mywedding");
```

---

## 2. Pemotongan Foto Interaktif (`ImageCropperModal`)

Komponen `ImageCropperModal` (`src/features/media/components/ImageCropperModal.tsx`) menyediakan fungsionalitas pemotongan gambar kanvas:
- **Pilihan Bentuk**: Lingkaran (Circular) untuk avatar profil mempelai, atau Persegi Panjang (Rectangular) untuk foto galeri / album.
- **Interaksi Pan & Drag**: Pengguna dapat menggeser posisi foto secara bebas.
- **Slider Zoom**: Pembesaran 1x hingga 3x.
- **Rotasi**: Tombol rotasi 90 derajat searah jarum jam.
- **Validasi File**:
  - Format yang didukung: JPEG, PNG, WebP.
  - Batas ukuran file: Maksimal 5 MB per foto.

---

## 3. Integrasi Foto Mempelai (`groom.photoUrl` & `bride.photoUrl`)

Foto profil kedua mempelai diintegrasikan langsung ke dalam struktur `WeddingData`:
```typescript
weddingData.groom.photoUrl = "data:image/webp;base64,...";
weddingData.bride.photoUrl = "data:image/webp;base64,...";
```

Otomatis dirender pada:
1. **Dashboard Mempelai Pria & Wanita**: Kartu `PhotoUploadCard` menampilkan foto aktif dengan tombol ganti foto dan hapus foto.
2. **Template Undangan**: Bagian profil kedua mempelai (`CoupleSection`) menampilkan foto yang telah dipotong, atau placeholder kaligrafi siluet jika belum diunggah.
3. **Sampul Undangan (`Cover`)**: Foto bersama dapat dijadikan latar belakang sampul.

---

## 4. Struktur Album Foto Pernikahan (`albumService.ts`)

Secara default, setiap pernikahan baru memiliki 3 album bawaan:
1. **Prewedding**: Album foto sebelum hari pernikahan.
2. **Akad Nikah**: Album prosesi ijab kabul suci.
3. **Resepsi Pernikahan**: Album perayaan bersama tamu undangan.

### Aturan Batasan Kuota Paket:
- **Paket Sakinah (Gratis)**: Maksimal **10 Foto** total di seluruh album.
- **Paket Mawaddah**: **Foto Tanpa Batas** (Unlimited).
- **Paket Warahmah**: **Foto Tanpa Batas** (Unlimited).

Jika kuota terlampaui pada paket Sakinah, sistem akan mencegah penambahan file baru dan memunculkan modal penawaran upgrade (`PackageUpgradeModal`).
