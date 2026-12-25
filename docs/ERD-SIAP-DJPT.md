# ERD-SIAP-DJPT — PostgreSQL/Supabase

## 1. Ringkasan

Schema utama berada pada `public` dan dibuat oleh `supabase/migrations/20261219000000_initial_schema.sql`.

- `employees`: data arsip pegawai.
- `users`: akun dan role.
- `audit_logs`: aktivitas pengguna.
- `import_batches`: metadata impor Excel.
- `migration_markers`: penanda migrasi legacy.

RLS aktif. Aplikasi backend memakai `SUPABASE_SERVICE_ROLE_KEY`, sehingga akses tabel dilakukan melalui server Next.js, bukan browser langsung.

## 2. ERD

```mermaid
erDiagram
    USERS ||--o{ AUDIT_LOGS : "user_id"
    USERS ||--o{ IMPORT_BATCHES : "uploaded_by"
    IMPORT_BATCHES ||--o{ EMPLOYEES : "last_batch_id"

    EMPLOYEES {
        uuid id PK
        text no_bendel UK
        text nama
        text full_name
        bigint no_bendel_sort UK
        text nip
        text kategori
        text pppk_type
        text status_data
        boolean duplikat_nip
        text catatan
        text no_rak
        text no_kotak
        text photo_path
        uuid last_batch_id
        uuid created_by
        timestamptz created_at
        timestamptz updated_at
    }

    USERS {
        uuid id PK
        text username UK
        text full_name
        text role
        text password_hash
        boolean is_active
        timestamptz created_at
    }

    AUDIT_LOGS {
        uuid id PK
        timestamptz created_at
        text username
        text action
        text target_table
        text target_id
        jsonb detail
        uuid user_id
    }

    IMPORT_BATCHES {
        uuid id PK
        text file_name
        text backup_path
        integer total_rows
        integer inserted_rows
        integer skipped_rows
        uuid uploaded_by
        timestamptz created_at
        text original_name
        timestamptz imported_at
        text imported_by
        integer added
        integer identical
        integer conflicts
        integer invalid
        text status
        text error
    }

    MIGRATION_MARKERS {
        text key PK
        timestamptz completed_at
    }
```

## 3. Catatan Relasi

Schema migration tidak membuat foreign key eksplisit untuk `employees.last_batch_id`, `employees.created_by`, `audit_logs.user_id`, atau `import_batches.uploaded_by`. Hubungan di atas bersifat logis aplikasi.

- `employees.last_batch_id` menunjuk batch yang terakhir menyentuh record.
- `employees.created_by` dimaksudkan sebagai referensi pembuat.
- `audit_logs.user_id` dapat diisi dari akun terkait.
- `import_batches.uploaded_by` menyimpan UUID akun pada model baru, tetapi implementasi saat ini menulis `null` dan menggunakan `imported_by` sebagai username teks.

Untuk integritas fisik yang lebih ketat, foreign key dapat ditambahkan pada migrasi baru setelah data lama dinormalisasi.

## 4. Constraint dan Index

### Employees

- `no_bendel` unik melalui `employees_no_bendel_unique_idx`.
- `no_bendel_sort` unik jika tidak null melalui `employees_no_bendel_sort_unique_idx`.
- `no_bendel_sort` adalah generated column: angka murni dari `no_bendel`.
- `kategori` dibatasi `PNS`, `PPPK`, `LAINNYA`.
- `pppk_type` dibatasi null, `PENUH_WAKTU`, atau `PARUH_WAKTU`.
- `status_data` dibatasi `lengkap`, `tanpa_nip`, atau `perlu_cek`.
- Index pencarian: GIN `full_name`, B-tree `nip`, dan B-tree `no_bendel_sort`.

### Users

- `username` unik.
- `role` dibatasi `ADMIN_UTAMA` atau `USER`.
- `is_active` digunakan untuk menonaktifkan akun secara logis.

### Import Batches

- `status` dibatasi `processing`, `completed`, atau `failed`.
- `file_name` digunakan sebagai nama file fisik backup.
- `backup_path` menyimpan path relatif/logis, sedangkan file sebenarnya berada pada filesystem server.

### Audit Logs

- `detail` bertipe `jsonb`.
- `username` disimpan sebagai teks untuk menjaga jejak meski akun kemudian dihapus.

## 5. Foto Pegawai

Foto **tidak disimpan sebagai BLOB pada PostgreSQL**.

- `employees.photo_path` tersedia sebagai metadata.
- Implementasi endpoint saat ini mengabaikan `photo_path` dan membaca:

```text
data/foto/<NIP>.jpg
data/foto/<NIP>.jpeg
data/foto/<NIP>.png
data/foto/<NIP>.webp
```

- Endpoint `GET /api/foto/[nip]` memvalidasi NIP 9–20 digit.
- Endpoint memerlukan session.
- Foto bersifat private dan menggunakan `Cache-Control: private, max-age=3600`.
- Untuk deployment LAN, folder `data/foto` harus persisten dan dibackup.

## 6. Session dan File Lokal

Session tidak disimpan pada tabel database.

- `data/session.key` menjadi secret HMAC server.
- `data/revoked_sessions.json` menyimpan session yang dicabut.
- `data/backups/` menyimpan file Excel yang diimpor.
- `data/import_batches.json` dan `data/users.json` dapat menjadi sumber migrasi legacy.

Karena file lokal tidak masuk Git, serah terima harus menyiapkan/menyalin folder `data/` secara terpisah atau memakai volume persisten.

## 7. Data Dictionary Ringkas

| Field | Tipe/Format | Keterangan |
|---|---|---|
| `employees.no_bendel` | text | Nilai sumber; bisa berformat `BENDEL-0001` |
| `employees.no_bendel_sort` | bigint generated | Angka murni untuk urutan dan unique |
| `employees.nip` | text | NIP/NI PPPK; kosong diperbolehkan |
| `employees.kategori` | enum-like text | PNS/PPPK/LAINNYA |
| `employees.pppk_type` | text nullable | PENUH_WAKTU/PARUH_WAKTU |
| `employees.status_data` | enum-like text | lengkap/tanpa_nip/perlu_cek |
| `users.role` | enum-like text | ADMIN_UTAMA/USER |
| `import_batches.status` | enum-like text | processing/completed/failed |

