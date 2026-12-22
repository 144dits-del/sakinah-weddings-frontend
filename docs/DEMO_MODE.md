# Mode Demo Pengujian Paket (Demo Mode Switcher) — SakinahWeb

Dokumen ini menjelaskan mekanisme pengujian fitur berbayar tanpa risiko manipulasi status transaksi riil.

---

## 1. Tujuan Fitur

Selama tahap pengembangan, evaluasi internal, dan pengujian QA, penguji dan evaluator membutuhkan cara instan untuk membuka fitur-fitur berbayar (seperti Background Music, Amplop Digital, Galeri Tanpa Batas, dan Custom Domain) tanpa harus memalsukan pembayaran pada database transaksi akun.

---

## 2. Arsitektur Isolasi (`sakinah_demo_package_override`)

Sistem memisahkan dua konsep penyimpanan:
1. **Paket Asli Akun (`sakinah_current_package`)**: Menyimpan status paket nyata yang sah dari onboarding atau pesanan terverifikasi.
2. **Demo Package Override (`sakinah_demo_package_override`)**: Kunci sementara di browser yang mengesampingkan pembacaan hak akses lokal untuk keperluan pratinjau.

```
                  [ getEffectivePackage() ]
                             │
            ┌────────────────┴────────────────┐
   [ Demo Override Aktif? ]          [ Tidak Ada Override ]
            │                                 │
   Kembalikan Override               Kembalikan Paket Asli
 (Sakinah / Mawaddah / Warahmah)   (Sakinah jika belum bayar)
```

Implementasi pada `src/features/packages/packagePermissions.ts`:
```typescript
export function getEffectivePackage(): PackageTier {
  const demoOverride = getDemoPackageOverride();
  if (demoOverride) {
    return demoOverride;
  }
  const stored = getStoredPackage();
  if (stored === "Mawaddah" || stored === "Warahmah") {
    return stored;
  }
  return "Sakinah";
}
```

---

## 3. Komponen UI `DemoPackageSwitcher`

Komponen diletakkan di bagian atas halaman Dashboard dan menampilkan:
- **Banner Peringatan**: Lencana kuning amber bertuliskan `MODE DEMO — Bukan Paket Berbayar` agar penguji tidak menyalahartikan mode pengujian sebagai lisensi produksi.
- **Pilihan Paket Cepat**: Tombol pilihan 3 paket:
  - `Sakinah (Gratis)`
  - `Mawaddah (Rp89.000)`
  - `Warahmah (Rp199.000)`
- **Tombol Reset**: Mengembalikan pembacaan sistem ke paket asli akun.
- **Event Bus Global**: Memicu event kustom `sakinah_package_changed` pada window object sehingga komponen sidebar, dashboard overview, dan pembatas fitur langsung sinkron tanpa perlu refresh browser.
