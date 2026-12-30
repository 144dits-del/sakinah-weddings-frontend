# Memasang simpan server lewat Lovable

Kode dari GitHub tidak otomatis memasang database atau fungsi. Lovable menjalankan file di `supabase/migrations/` hanya jika diminta ([dokumentasi](https://docs.lovable.dev/features/database#how-migrations-run)).

## 1. Masukkan kode ke branch yang aktif di Lovable

Buka pengaturan GitHub di project Lovable dan lihat nama branch aktifnya. Commit fitur ini harus sampai ke branch tersebut. Repo ini punya `main` dan `lovable-sync` yang isinya sudah berbeda, jadi jangan menebak.

## 2. Isi secret

Di **More → Secrets**, tambahkan `SAKINAH_APP_ORIGIN` dengan alamat tempat pengguna membuka aplikasi, yaitu `https://sakinah.studio`. Tulis tanpa garis miring di akhir. Hanya satu alamat yang diterima, sehingga simpan server tidak berfungsi dari alamat lain, termasuk pratinjau di editor Lovable.

Jangan isi `SAKINAH_PAYMENTS_ENABLED`. Tanpa secret itu, checkout tetap mati.

`sakinah.studio` berjalan di Cloudflare, terpisah dari tombol Publish di Lovable. Setiap perubahan di `main` perlu dipasang dengan `npm run build:cloudflare` lalu `npm run deploy` (Node 22, sudah `wrangler login`). Alamat ini juga tertulis di `src/lib/utils.ts`; ubah keduanya bersamaan.

## 3. Kirim permintaan ini di chat Lovable

```text
Pasang backend yang sudah ada di repo. Jangan menulis ulang atau mengubah file.

1. Jalankan tiga file migrasi ini sesuai urutan, persis seperti isinya:
   - supabase/migrations/20261115000000_qrisgate_subscriptions.sql
   - supabase/migrations/20261121000000_invitation_data.sql
   - supabase/migrations/20261227000000_invitation_service_role_grants.sql
2. Deploy edge function sakinah-invitations dan sakinah-checkout dengan verify_jwt = true, sesuai supabase/config.toml.
3. Jangan deploy sakinah-webhook dan jangan menambah secret SAKINAH_PAYMENTS_ENABLED.

Jika ada migrasi yang gagal, berhenti dan tampilkan pesan errornya. Jangan memperbaikinya dengan melonggarkan RLS atau grant.
```

`sakinah-checkout` ikut dipasang karena dashboard memakainya untuk membaca paket. Pembuatan pembayaran tetap ditolak selama `SAKINAH_PAYMENTS_ENABLED` kosong.

## 4. Terbitkan dan periksa

1. Terbitkan aplikasi, lalu buka dari alamat yang diisi pada langkah 2.
2. Masuk dengan akun uji, isi nama mempelai dan alamat, lalu tekan **Simpan ke server**. Status harus menjadi "sudah tersimpan di server".
3. Masuk dengan akun yang sama di browser lain. Undangan yang sama harus muncul.
4. Masuk dengan akun berbeda. Undangan tadi tidak boleh terlihat.

## 5. Pasang publikasi undangan

Langkah ini untuk project yang sudah menjalankan tiga migrasi di atas. Urutannya penting: fungsi versi baru membaca kolom yang dibuat migrasi, jadi migrasi harus selesai lebih dulu.

```text
Pasang publikasi undangan dari repo. Jangan menulis ulang atau mengubah file.

1. Jalankan supabase/migrations/20261227120000_invitation_publication.sql persis seperti isinya. Tiga migrasi sebelumnya sudah terpasang, jangan dijalankan lagi.
2. Setelah migrasi berhasil, deploy ulang edge function sakinah-invitations dengan verify_jwt = true.
3. Jangan deploy sakinah-webhook dan jangan menambah secret SAKINAH_PAYMENTS_ENABLED.

Jika migrasi gagal, berhenti dan tampilkan pesan errornya. Jangan memberi akses baca tabel ke anon.
```

Terbitkan aplikasi, lalu periksa dari `https://sakinahweb.lovable.app`:

1. Tekan **Publikasikan** di dashboard, salin tautannya, dan buka di HP lain tanpa masuk. Nama, jadwal, dan lokasi harus tampil.
2. Ubah lokasi acara. Tamu tetap melihat lokasi lama sampai **Perbarui undangan** ditekan.
3. Tekan **Tarik undangan**. Tautan harus menampilkan "Undangan tidak ditemukan".
