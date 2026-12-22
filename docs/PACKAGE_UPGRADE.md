# Sistem Hak Akses & Upgrade Paket — SakinahWeb

Dokumen ini mendokumentasikan sistem hak akses terpusat (`centralized package permissions`), penentuan harga upgrade, dan alur checkout peningkatan paket.

---

## 1. Katalog Paket SakinahWeb

| Parameter | Sakinah (Gratis) | Mawaddah | Warahmah |
|---|---|---|---|
| **Harga Normal** | Rp0 | Rp100.000 | Rp250.000 |
| **Harga Promo** | **Rp0** | **Rp89.000** | **Rp199.000** |
| **Masa Aktif** | Selamanya | Selamanya (Lifetime) | Selamanya (Lifetime) |
| **Batas Tamu** | 50 Tamu | Unlimited | Unlimited |
| **Batas Galeri Foto** | 10 Foto | Unlimited | Unlimited |
| **Musik Latar (BGM)** | ❌ | ✅ | ✅ |
| **Amplop & Kado Digital**| ❌ | ✅ | ✅ |
| **Cerita Cinta (Love Story)**| ❌ | ✅ | ✅ |
| **Wedding Wall & Ucapan** | ❌ | ✅ | ✅ |
| **Slide Foto & Video** | ❌ | ✅ | ✅ |
| **Custom Domain (.id)** | ❌ | ❌ | ✅ |
| **Custom Desain Khusus** | ❌ | ❌ | ✅ |
| **Dukungan Prioritas** | Standar | Prioritas | Dedicated VIP |

---

## 2. Pemeriksaan Hak Akses Terpusat (`canUseFeature`)

Untuk menghindari logika pemeriksaan paket yang tersebar dan tidak konsisten di berbagai komponen UI, seluruh kontrol hak akses dialirkan melalui satu fungsi pada `src/features/packages/packagePermissions.ts`:

```typescript
export function canUseFeature(packageTier: PackageTier, featureId: FeatureId): boolean {
  const meta = PACKAGE_CATALOG[packageTier];
  return meta.features.includes(featureId);
}
```

### Keunggulan:
- Perubahan hak akses fitur cukup dilakukan pada konfigurasi `PACKAGE_CATALOG`.
- Komponen cukup memanggil `if (!canUseFeature(currentTier, "music_selector")) { ... }`.
- Mode Demo Override secara otomatis dievaluasi di layer `getEffectivePackage()` sehingga seluruh komponen langsung terupdate secara harmonis.

---

## 3. Aturan Harga Upgrade (`calculateUpgradePrice`)

Sesuai ketentuan arsitektur bisnis SakinahWeb:
1. **Dari Sakinah ke Mawaddah**:
   - Harga: **Rp89.000**.
2. **Dari Sakinah ke Warahmah**:
   - Harga: **Rp199.000**.
3. **Dari Mawaddah ke Warahmah**:
   - Tidak menggunakan selisih otomatis (prorata fiktif).
   - Harga final upgrade adalah harga penuh paket tujuan: **Rp199.000** (atau sesuai aturan konfigurasi promosi backend).

```typescript
export function calculateUpgradePrice(fromTier: PackageTier, toTier: PackageTier): number {
  if (fromTier === toTier) return 0;
  if (fromTier === "Sakinah" && toTier === "Mawaddah") return 89000;
  if (fromTier === "Sakinah" && toTier === "Warahmah") return 199000;
  if (fromTier === "Mawaddah" && toTier === "Warahmah") return 199000;
  return PACKAGE_CATALOG[toTier].price;
}
```

---

## 4. Modal Checkout Upgrade (`PackageUpgradeModal`)

Ketika pengguna mengklik "Upgrade Paket" atau mencoba membuka fitur terkunci:
1. Menampilkan paket aktif saat ini.
2. Menampilkan pilihan paket tujuan dengan perbandingan fitur yang didapatkan.
3. Menampilkan rincian harga transparan dalam format Rupiah (`Rp89.000` / `Rp199.000`).
4. Pilihan metode pembayaran simulasi (QRIS & Transfer Bank BCA).
5. Penegasan status kejujuran: Simulasi demo lokal tidak mengklaim aktivasi berbayar tanpa verifikasi webhook payment gateway backend.
