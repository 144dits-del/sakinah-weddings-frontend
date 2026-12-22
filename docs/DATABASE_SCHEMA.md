# Skema Basis Data & Spesifikasi Integrasi Backend — SakinahWeb

Dokumen ini mendefinisikan skema tabel basis data SQL (PostgreSQL / Supabase / SQLite) dan kontrak REST API untuk integrasi sistem tamu, check-in, media, dan transaksi paket dari frontend ke backend produksi.

---

## 1. Relasi Entitas (Entity-Relationship Diagram)

```
┌──────────────────┐       1:N       ┌─────────────────────┐
│     weddings     ├─────────────────┤    wedding_guests   │
│ (id, subdomain)  │                 │  (id, token, qr)    │
└─────────┬────────┘                 └─────────────────────┘
          │
          │ 1:N                      ┌─────────────────────┐
          ├──────────────────────────┤   wedding_albums    │
          │                          │   (id, name, cover) │
          │                          └──────────┬──────────┘
          │                                     │ 1:N
          │                          ┌──────────┴──────────┐
          │                          │    album_photos     │
          │                          │   (id, url, caption)│
          │                          └─────────────────────┘
          │ 1:N                      ┌─────────────────────┐
          └──────────────────────────┤   checkin_staff     │
                                     │   (id, name, pass)  │
                                     └─────────────────────┘
```

---

## 2. Definisi Skema Tabel SQL

### Tabel `wedding_guests`
Menyimpan seluruh data tamu undangan, token unik, status RSVP, dan riwayat kedatangan resepsi.

```sql
CREATE TYPE rsvp_status_enum AS ENUM ('Hadir', 'Tidak Hadir', 'Belum Pasti');
CREATE TYPE checkin_status_enum AS ENUM ('Sudah Datang', 'Belum Datang');
CREATE TYPE guest_category_enum AS ENUM (
  'Keluarga Inti', 
  'Keluarga Besar', 
  'Sahabat', 
  'VIP', 
  'Rekan Kerja', 
  'Umum'
);

CREATE TABLE wedding_guests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  category guest_category_enum NOT NULL DEFAULT 'Umum',
  phone VARCHAR(50),
  address VARCHAR(255),
  quota INT NOT NULL DEFAULT 2,
  actual_pax INT,
  rsvp_status rsvp_status_enum NOT NULL DEFAULT 'Belum Pasti',
  rsvp_pax INT DEFAULT 0,
  rsvp_note TEXT,
  rsvp_updated_at TIMESTAMPTZ,
  checkin_status checkin_status_enum NOT NULL DEFAULT 'Belum Datang',
  checkin_time TIMESTAMPTZ,
  checked_in_by_staff_id UUID REFERENCES checkin_staff(id) ON DELETE SET NULL,
  checked_in_by_staff_name VARCHAR(255),
  invitation_code VARCHAR(32) NOT NULL UNIQUE,
  invitation_token VARCHAR(128) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indeks untuk lookup cepat saat scan kamera
CREATE INDEX idx_wedding_guests_lookup ON wedding_guests(wedding_id, invitation_token);
CREATE INDEX idx_wedding_guests_code ON wedding_guests(wedding_id, invitation_code);
```

---

### Tabel `wedding_albums` & `album_photos`
Menyimpan album dan galeri foto terstruktur.

```sql
CREATE TABLE wedding_albums (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  cover_url TEXT,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE album_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id UUID NOT NULL REFERENCES wedding_albums(id) ON DELETE CASCADE,
  wedding_id UUID NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  caption VARCHAR(255),
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_album_photos_wedding ON album_photos(wedding_id);
```

---

### Tabel `checkin_staff`
Akun petugas penerima tamu dengan izin terbatas untuk route `/checkin`.

```sql
CREATE TABLE checkin_staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id UUID NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  access_code VARCHAR(32) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 3. Kontrak REST API Endpoint

| Method | Endpoint | Deskripsi | Akses |
|---|---|---|---|
| `GET` | `/api/weddings/:subdomain/guests` | Mengambil daftar tamu & statistik kehadiran | Pasangan (JWT) |
| `POST` | `/api/weddings/:subdomain/guests` | Mendaftarkan tamu baru | Pasangan (JWT) |
| `PATCH` | `/api/weddings/:subdomain/guests/:id` | Mengubah nama, kuota, atau kategori tamu | Pasangan (JWT) |
| `DELETE`| `/api/weddings/:subdomain/guests/:id` | Menghapus tamu | Pasangan (JWT) |
| `POST` | `/api/public/rsvp` | Submit konfirmasi RSVP personal | Publik via Token |
| `POST` | `/api/checkin/verify` | Memverifikasi dan mencatat check-in QR Code | Petugas (Akses Terbatas) |
| `GET` | `/api/weddings/:subdomain/albums` | Mengambil daftar album dan foto | Publik / Admin |
| `POST` | `/api/weddings/:subdomain/albums/:id/photos` | Upload foto ke album | Pasangan (JWT) |
