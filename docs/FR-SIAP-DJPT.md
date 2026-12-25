# FR-SIAP-DJPT — Spesifikasi Kebutuhan Fungsional

Dokumen ini menjelaskan kebutuhan fungsional SIAP DJPT untuk mode intranet/LAN. Implementasi menggunakan Next.js App Router, API route server-side, Supabase/PostgreSQL, dan penyimpanan file lokal.

## 1. Ruang Lingkup

| Modul | Pemakai | Tujuan |
|---|---|---|
| Autentikasi | USER, ADMIN_UTAMA | Masuk, sesi, logout, setup akun awal |
| Dashboard/Detail | USER, ADMIN_UTAMA | KPI, pencarian, filter, detail, locator |
| Tambah Pegawai | USER, ADMIN_UTAMA | Input manual dan impor Excel |
| Perbaikan Data | ADMIN_UTAMA | Edit/hapus arsip bermasalah |
| Cetak Label SIK | USER, ADMIN_UTAMA | Preview dan cetak label 1 kolom |
| Ekspor | USER, ADMIN_UTAMA | Download arsip ke `.xlsx` |
| Kelola Akun | ADMIN_UTAMA | Tambah/edit/hapus akun dan role |
| Audit/Backup | ADMIN_UTAMA | Audit log dan unduh file backup impor |

## 2. Autentikasi dan Otorisasi

### FR-AUTH-01 Login

- Pengguna memasukkan username dan password.
- Sistem memvalidasi akun aktif dan password bcrypt.
- Berhasil: membuat session cookie HMAC dengan masa berlaku 8 jam.
- Gagal: menampilkan pesan tidak sesuai dan tidak membuat sesi.
- Login berhasil dicatat pada audit log.

### FR-AUTH-02 Session

- API server membaca cookie `siap_djpt_session`.
- Cookie bersifat `HttpOnly`, `SameSite=Lax`, dan `Secure` pada production.
- Session yang dicabut ditolak melalui `data/revoked_sessions.json`.
- `GET /api/auth/session` mengembalikan profil publik pengguna aktif.

### FR-AUTH-03 Role

- `USER` dapat memakai dashboard, detail, label, ekspor, dan tambah pegawai.
- `ADMIN_UTAMA` mendapat seluruh fitur USER plus perbaikan data, akun, audit, dan backup.
- Endpoint admin wajib memeriksa role server-side.

### FR-AUTH-04 Setup Admin Awal

- Jika tabel users kosong, aplikasi dapat menyiapkan admin dari `INITIAL_ADMIN_USERNAME` dan `INITIAL_ADMIN_PASSWORD`.
- Jika tidak disediakan, halaman setup awal dapat digunakan.
- Username 3–32 karakter; password minimal 8 karakter.

## 3. Dashboard dan Detail Pegawai

### FR-DASH-01 KPI

- Sistem menampilkan total arsip, PNS, PPPK, PPPK Penuh, PPPK Paruh, lengkap, tanpa NIP, dan perlu cek.
- Nilai dihitung dari `employees` dan dapat disegarkan setelah mutasi data.

### FR-DASH-02 Pencarian dan Filter

- Pencarian mendukung nama, NIP, nomor bendel, dan teks umum.
- Filter kategori: ALL/PNS/PPPK/PENUH_WAKTU/PARUH_WAKTU.
- Filter status: ALL/lengkap/tanpa_nip/perlu_cek/bermasalah.
- Filter nomor bendel mendukung rentang `bendel_from` dan `bendel_to`.
- Hasil dipaginasi dan dibatasi oleh API.

### FR-DASH-03 Detail/Locator

- Pemilih dapat membuka detail pegawai.
- Detail menampilkan nama, NIP/NI PPPK, kategori, nomor bendel, rak/kotak, status, dan catatan.
- Foto dibaca dari `data/foto/<NIP>.<ext>` melalui `GET /api/foto/[nip]`.
- Foto adalah data lokal server, bukan kolom database.

### FR-DASH-04 Mutasi dari Detail

- Penghapusan arsip pada dashboard hanya tersedia untuk ADMIN_UTAMA.
- ADMIN_UTAMA dapat memperbaiki atau menghapus data melalui menu Perbaikan Data.

## 4. Tambah Pegawai

### FR-ADD-01 Input Manual

- Field wajib: nama, kategori, nomor bendel.
- NIP opsional dan dibatasi 1–20 digit angka.
- Nomor bendel menerima angka atau teks dengan prefix `BENDEL-`.
- Sistem memformat nilai menjadi angka positif untuk insert.

### FR-ADD-02 Auto-fill Urutan

- Saat form dibuka, sistem meminta urutan terakhir.
- Field bendel otomatis terisi `nextNumber` hanya jika pengguna belum mengedit manual.
- Pilihan kategori dapat memfilter urutan PNS/PPPK/tipe PPPK.
- Tombol **Cek Urutan Terakhir** melakukan refresh server.

### FR-ADD-03 Pengecekan Duplikat

- Setelah user mengubah bendel manual, sistem melakukan debounce cek nomor.
- Jika sudah ada, tampilkan nama pemilik dan blokir submit.
- Jika terjadi race condition saat insert, API mengembalikan 409 dan saran nomor berikutnya.

### FR-ADD-04 Impor Excel

- Format `.xlsx` atau `.xls`, maksimum 25 MB.
- Sistem menyimpan salinan fisik ke `data/backups/`.
- Metadata batch disimpan pada tabel `import_batches`.
- Parser membaca nama, NIP, bendel, kategori, rak/kotak, dan warna font untuk PPPK.
- Smart Diff membandingkan nomor bendel, melewati data identik, dan memasukkan baris baru.
- Hasil mencakup added, identical, conflicts, dan invalid.

## 5. Perbaikan Data

### FR-EDIT-01 Perbaikan

- ADMIN_UTAMA dapat mengubah nama, NIP, bendel, kategori, dan catatan.
- Nomor bendel yang dipakai record lain ditolak dengan 409.
- Perubahan dicatat pada audit log.

### FR-EDIT-02 Penghapusan

- ADMIN_UTAMA dapat menghapus satu arsip atau beberapa arsip.
- Penghapusan massal dibatasi maksimal 200 ID.
- Audit mencatat jumlah dan ringkasan bendel yang dihapus.

## 6. Cetak Label SIK

### FR-LABEL-01 Queue Cetak

- Antrean awal kosong (`0 label`).
- Pengguna dapat memilih pegawai atau memuat seluruh kategori.
- Queue tidak boleh memuat duplikat identitas.
- Penghapusan satu nama hanya mengubah queue lokal tanpa re-fetch API.

### FR-LABEL-02 Preview

- Preview memakai satu kolom, satu baris per pegawai.
- Setiap baris memiliki garis potong dashed dan ikon gunting pada layar.
- Empty state ditampilkan jika queue kosong.
- Preview tidak memakai slot kosong/grid stiker.

### FR-LABEL-03 Desain Kartu

- Kartu menampilkan nama, NIP/NI PPPK, kategori, logo/binder, dan nomor bendel.
- Panel punggung menampilkan angka bendel saja, tanpa QR/barcode/prefix.
- PNS memakai aksen merah; PPPK memakai aksen kuning/amber.
- PNS dan PPPK memakai struktur kartu yang sama.

### FR-LABEL-04 Print 1:1

- Print menggunakan satuan `mm`, `box-sizing: border-box`, dan print color exact.
- `@media print` menonaktifkan transform preview dan memakai lebar penuh.
- Garis potong tetap dapat dicetak; ikon bantu dapat disembunyikan.
- Pengguna diarahkan memilih **Print Scale 100% / Actual Size**.

## 7. Ekspor Excel

### FR-EXP-01 Konfigurasi

- Pengguna memilih kategori, kolom, dan urutan.
- Kolom tersedia: NO, NAMA, NIP, NO_BENDEL.
- Ekspor dapat difilter berdasarkan kategori/status/pencarian.

### FR-EXP-02 Output

- API menghasilkan workbook `.xlsx`.
- `NO. BENDEL` ditulis dalam format `BENDEL-0000`.
- Nama file berisi tipe ekspor dan tanggal.
- Ekspor dicatat pada audit log.
- Riwayat ekspor browser disimpan di `localStorage`.

## 8. Kelola Akun

### FR-USER-01 Tambah Akun

- ADMIN_UTAMA dapat membuat akun USER atau ADMIN_UTAMA.
- Username unik, 3–32 karakter; password minimum 8 karakter.
- Password disimpan sebagai hash bcrypt.

### FR-USER-02 Edit/Hapus

- ADMIN_UTAMA dapat mengubah nama tampilan, role, dan password.
- Akun aktif tidak boleh diturunkan rolenya atau dihapus.
- Minimal satu ADMIN_UTAMA harus tetap ada.

## 9. Audit dan Backup

### FR-AUD-01 Audit

- Aktivitas login, create/update/delete arsip, impor, ekspor, dan akun dicatat.
- Audit menampilkan username, action, detail, dan waktu.
- Hanya ADMIN_UTAMA yang dapat melihat audit.

### FR-AUD-02 Backup

- Setiap impor menyimpan salinan fisik Excel ke `data/backups/`.
- Metadata batch disimpan pada Supabase.
- ADMIN_UTAMA dapat mengunduh backup berdasarkan `fileName`.
- Jika file fisik hilang, endpoint mengembalikan 404.

## 10. Kriteria Penerimaan Umum

- Semua API data wajib melewati validasi session.
- Error DB unik `23505` tidak ditampilkan sebagai error mentah.
- Nomor bendel menggunakan normalisasi angka murni dan padding konsisten.
- Kategori PNS/PPPK dan tipe PPPK mengikuti constraint database.
- Mode intranet berjalan pada `0.0.0.0:3000` melalui `scripts/start-intranet.bat`.
- `npx tsc --noEmit` harus lolos.

