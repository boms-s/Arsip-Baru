# SIAP DJPT 2027

[![Next.js](https://img.shields.io/badge/Next.js-16.5.1-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-149eca?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178c6?logo=typescript)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Database-Supabase-3ecf8e?logo=supabase)](https://supabase.com/)

SIAP DJPT 2027 adalah aplikasi web internal untuk mengelola, mencari, mengimpor, dan mencetak arsip kepegawaian Direktorat Jenderal Perikanan Tangkap. Data utama disimpan di Supabase dan akses aplikasi dibatasi berdasarkan peran pengguna.

## Fitur Utama

- **Dashboard KPI** untuk ringkasan total arsip, PNS, dan kategori PPPK.
- **Detail Pegawai & Locator** dengan pencarian arsip dan nomor bendel.
- **Kelola Data** untuk input manual dan impor Excel `.xlsx` / `.xls`; impor mendukung Smart Diff berdasarkan nomor bendel, deteksi warna font, serta penyimpanan salinan file backup.
- **Cetak Label SIK** dengan preview label dan nomor bendel yang jelas.
- **Ekspor `.xlsx`** dengan filter kategori dan pilihan kolom: NO, NAMA, NIP, dan NO. BENDEL.
- **Perbaikan Data** untuk memperbaiki data arsip.
- **Kelola Akun** dengan peran `ADMIN_UTAMA` dan `USER`.
- **Audit & Backup** untuk meninjau aktivitas serta mengunduh kembali file impor yang tersimpan.

## Tech Stack

| Area | Teknologi |
|---|---|
| Framework | Next.js `16.5.1` (App Router), React dan React DOM `19.3.1` |
| Bahasa | TypeScript `^5` |
| Styling | Tailwind CSS `4.3.3`, `@tailwindcss/turbopack` `4.3.3` |
| Database dan akses | Supabase, `@supabase/supabase-js` `^2.120.1`, `@supabase/ssr` `^0.12.7` |
| Excel | `exceljs` `^4.4.0`, `xlsx` `^0.18.5`, `cfb` `^1.2.2` |
| Autentikasi | `bcryptjs` `^3.0.3`, session cookie bertanda tangan HMAC |
| Ikon | `lucide-react` `^1.92.0` |
| Lint dan pemeriksaan tipe | ESLint `^10`, `eslint-config-next` `16.5.1`, TypeScript `^5` |

Versi di atas mengikuti `package.json`. Tanda `^` berarti versi kompatibel yang dipasang dapat mengikuti lockfile `package-lock.json`.

## Prasyarat

- Node.js **20.9.0 atau lebih baru**.
- npm (npm 10 atau lebih baru direkomendasikan).
- Git.
- Project dan akun Supabase dengan akses untuk menjalankan SQL migration dan membuat API keys.

## Clone dan Instalasi

```bash
git clone https://github.com/boms-s/Arsip-Baru.git
cd Arsip-Baru
npm install
```

`npm install` memasang seluruh dependency aplikasi, termasuk Next.js, Supabase SDK, dan parser Excel, sesuai manifest dan lockfile. Tidak perlu memasang paket tersebut satu per satu.

## Konfigurasi Environment

Salin `.env.example` menjadi `.env.local` di root repository:

```bash
copy .env.example .env.local
```

Kemudian isi nilai yang sesuai:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# Opsional: buat/semaikan akun admin awal saat tabel users masih kosong.
INITIAL_ADMIN_USERNAME=admin
INITIAL_ADMIN_PASSWORD=replace-with-a-strong-password
```

Ganti semua nilai contoh dengan nilai untuk project sendiri. File `.env.local` diabaikan Git melalui `.gitignore`; jangan commit atau membagikan API key maupun kata sandi.

- `NEXT_PUBLIC_SUPABASE_URL`: URL project dari **Supabase Dashboard → Project Settings → API** untuk cloud, atau URL Supabase self-hosted pada jaringan lokal.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: publishable key dari halaman API Keys. Prefix `NEXT_PUBLIC_` berarti nilainya dapat tersedia di bundle browser; gunakan hanya publishable key di sini.
- `SUPABASE_SERVICE_ROLE_KEY`: service role/secret key dari pengaturan API project. Server aplikasi memerlukannya untuk operasi database yang dilindungi RLS. **Jangan** beri prefix `NEXT_PUBLIC_`, jangan gunakan di kode client, dan jangan pernah publikasikan nilainya.
- `INITIAL_ADMIN_USERNAME` dan `INITIAL_ADMIN_PASSWORD` bersifat opsional. Jika diisi saat tabel `users` masih kosong, aplikasi dapat menyiapkan akun `ADMIN_UTAMA` awal. Username harus 3–32 karakter dan kata sandi minimal 8 karakter. Jika tidak disetel, akun admin pertama dapat dibuat melalui halaman setup awal di `/login`.

Setelah membuat atau mengubah `.env.local`, restart development server agar konfigurasi terbaca.

## Setup Database Supabase

1. Buka **Supabase Dashboard → SQL Editor** untuk project yang dipakai aplikasi.
2. Buka file [`supabase/migrations/20261219000000_initial_schema.sql`](./supabase/migrations/20261219000000_initial_schema.sql), salin seluruh isinya, lalu jalankan di SQL Editor.
3. Pastikan query selesai tanpa error. Jalankan migration sebelum menggunakan aplikasi.

Migration menyiapkan tabel berikut pada schema `public`:

| Tabel | Kegunaan |
|---|---|
| `employees` | Data pegawai dan arsip, termasuk nomor bendel, kategori, status data, dan indeks pencarian/urutan. Nomor bendel memiliki constraint unik; NIP tidak dijadikan kunci unik. |
| `users` | Username, nama, role, hash kata sandi, dan status akun aktif. Role yang didukung: `ADMIN_UTAMA` dan `USER`. |
| `import_batches` | Metadata impor, ringkasan hasil, status, dan referensi file backup. |
| `audit_logs` | Catatan aktivitas autentikasi dan operasi penting aplikasi. |

Migration juga membuat `migration_markers` untuk menandai migrasi data legacy. RLS diaktifkan; akses aplikasi ke tabel dilakukan oleh backend menggunakan `SUPABASE_SERVICE_ROLE_KEY`. File backup fisik impor disimpan di `data/backups/` pada filesystem server, sedangkan metadata batch disimpan di Supabase. Pastikan folder `data/` berada pada penyimpanan persisten jika aplikasi dijalankan pada platform dengan filesystem sementara.

## Menjalankan Aplikasi dan Script

Jalankan server development:

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000). Jika belum ada akun, ikuti setup admin awal di halaman login (kecuali akun awal sudah disiapkan dari environment).

Build dan jalankan mode production lokal:

```bash
npm run build
npm run start
```

Untuk serah terima tanpa VS Code pada LAN/Wi-Fi, jalankan
`scripts\start-intranet.bat` setelah `npm run build`. Batch tersebut akan
menjalankan server production pada `0.0.0.0:3000`.

Script yang tersedia:

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Menjalankan Next.js dalam mode development. |
| `npm run build` | Membuat production build. |
| `npm run start` | Menjalankan production build; jalankan `npm run build` terlebih dahulu. |
| `npm run start:lan` | Menjalankan production server pada `0.0.0.0:3000` agar dapat diakses melalui LAN. |
| `scripts\start-intranet.bat` | Menjalankan `npm run start:lan` dari root repo tanpa VS Code. |
| `npm run lint` | Menjalankan ESLint. |
| `npx tsc --noEmit` | Memeriksa tipe TypeScript tanpa menghasilkan file output. |
| `npm run sync:excel` | Script sinkronisasi legacy: membaca `data/master_arsip.xls` dan membuat atau menimpa `data/arsip.json`. Script ini tidak menggantikan fitur impor Excel aplikasi. |

## Struktur Folder

| Folder | Isi |
|---|---|
| `app/` | Halaman App Router dan endpoint API untuk arsip, impor/ekspor, autentikasi, akun, audit, dan backup. |
| `components/` | Komponen UI bersama, tampilan dashboard, ekspor, label, dan pengelolaan data. |
| `features/` | Fitur UI yang dikelompokkan berdasarkan domain, termasuk formulir pegawai. |
| `lib/` | Akses Supabase, autentikasi/session, arsip, import Excel, audit, backup, dan helper bisnis. |
| `supabase/migrations/` | SQL untuk menyiapkan schema database Supabase. |
| `data/` | Data lokal/legacy dan file backup impor; seluruh folder ini diabaikan Git. |
| `scripts/` | Script utilitas, termasuk sinkronisasi Excel legacy. |
| `public/` | Asset statis aplikasi. |
| `hooks/` | React hooks yang digunakan oleh komponen. |

## Troubleshooting

- **Environment belum terbaca atau error konfigurasi Supabase**: pastikan `.env.local` berada di root project, nama variabel tepat, dan semua nilai sudah diisi. Hentikan lalu jalankan ulang `npm run dev`.
- **Error constraint kategori atau status dari Supabase**: jalankan migration terbaru dari `supabase/migrations/20261219000000_initial_schema.sql`. Nilai kategori yang diizinkan adalah `PNS`, `PPPK`, atau `LAINNYA`; `pppk_type` adalah `PENUH_WAKTU` atau `PARUH_WAKTU`; status data adalah `lengkap`, `tanpa_nip`, atau `perlu_cek`.
- **Port 3000 sudah digunakan**: jalankan development server pada port lain:

  ```bash
  npm run dev -- -p 3001
  ```

  Kemudian buka [http://localhost:3001](http://localhost:3001).
- **File backup impor tidak tersedia setelah deployment/restart**: backup fisik berada di `data/backups/` pada disk lokal server. Gunakan persistent volume atau media penyimpanan persisten pada deployment; metadata Supabase tidak menyimpan isi file tersebut.
