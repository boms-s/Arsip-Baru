## SIAP DJPT 2027

Sistem lokal untuk pengelolaan arsip kepegawaian DJPT dengan peran
`ADMIN_UTAMA` dan `USER`.

### Menjalankan aplikasi

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`. Pada penggunaan pertama, halaman login meminta
pembuatan akun admin utama. Gunakan username 3–32 karakter dan kata sandi
minimal 8 karakter. Admin dapat membuat akun `USER` dan admin lain melalui
menu **Kelola Akun**.

### Data lokal

- Akun disimpan di `data/users.json`; kata sandi hanya disimpan sebagai hash
  bcrypt.
- Arsip tersimpan di `data/arsip.json`. Jika belum ada, impor Excel atau input
  manual akan membuat penyimpanan tersebut.
- File impor dan metadata batch disimpan di `data/backups/` dan
  `data/import_batches.json`; log audit disimpan di `data/audit-log.json`.
- Semua lokasi tersebut diabaikan Git melalui `.gitignore`; cadangkan folder
  `data/` secara terpisah pada server.
- Workbook impor mendukung worksheet `no bendel` dengan kolom NAMA, NIP, dan
  NO BENDEL (atau kolom B/C/D format lama), serta sheet `label map pns` dan
  `label map pppk`. Font merah pada baris PPPK menandai Paruh Waktu; font lain
  menandai Penuh Waktu.

### Pemeriksaan

```bash
npx tsc --noEmit
npm run lint
npm run build
```
