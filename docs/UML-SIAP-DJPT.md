# UML-SIAP-DJPT — Use Case, Sequence, dan Component

## 1. Use Case Diagram

```mermaid
flowchart LR
    USER((USER))
    ADMIN((ADMIN_UTAMA))

    USER --> Login([Login])
    USER --> Search([Cari Arsip])
    USER --> Detail([Lihat Detail/Foto])
    USER --> Add([Tambah Pegawai])
    USER --> Import([Impor Excel])
    USER --> Label([Cetak Label SIK])
    USER --> Export([Ekspor Excel])

    ADMIN --> Login
    ADMIN --> Edit([Perbaiki/Hapus Arsip])
    ADMIN --> Accounts([Kelola Akun])
    ADMIN --> Audit([Lihat Audit])
    ADMIN --> Backup([Unduh Backup])

    ADMIN -. "mewarisi seluruh use case USER" .-> USER
```

Catatan: `ADMIN_UTAMA` mewarisi seluruh use case USER.

## 2. Sequence — Login

```mermaid
sequenceDiagram
    actor U as Pengguna
    participant UI as Login UI
    participant API as /api/auth/login
    participant USERS as lib/users
    participant DB as Supabase users
    participant AUD as lib/audit
    participant COOKIE as Session Cookie

    U->>UI: Username + password
    UI->>API: POST credentials
    API->>USERS: getUserByUsername()
    USERS->>DB: select active user
    DB-->>USERS: user + password_hash
    USERS-->>API: LocalUser
    API->>API: bcrypt.compare()
    alt Valid
        API->>AUD: writeAuditEntry(login)
        AUD->>DB: insert audit_logs
        API->>COOKIE: createSessionToken()
        COOKIE-->>UI: HttpOnly session cookie
        UI-->>U: Masuk ke dashboard
    else Invalid
        API-->>UI: 401
        UI-->>U: Pesan kredensial salah
    end
```

## 3. Sequence — Tambah Pegawai Manual

```mermaid
sequenceDiagram
    actor U as Pengguna
    participant FORM as AddPegawaiForm
    participant API as /api/arsip
    participant BEND as lib/bendel
    participant ARS as lib/arsip
    participant DB as Supabase employees
    participant AUD as lib/audit

    FORM->>API: GET action=bendel-sequence
    API->>ARS: getArsipRecords()
    ARS->>DB: select employees
    DB-->>ARS: records
    ARS-->>API: records
    API->>BEND: getBendelSequence()
    BEND-->>API: lastNumber,nextNumber
    API-->>FORM: urutan
    FORM->>FORM: auto-fill jika belum diedit

    U->>FORM: Submit nama/kategori/bendel
    FORM->>BEND: normalizeBendelNumber()
    FORM->>API: POST /api/arsip
    API->>ARS: getArsipRecordByNoBendel()
    ARS->>DB: maybeSingle()
    alt Duplikat
        DB-->>API: existing
        API-->>FORM: 409 + suggestion
    else Baru
        API->>ARS: createArsipRecord()
        ARS->>DB: insert employees
        alt Unique violation 23505
            DB-->>ARS: duplicate error
            ARS-->>API: SupabaseOperationError
            API-->>FORM: 409 + suggestion
        else Berhasil
            DB-->>ARS: inserted row
            API->>AUD: writeAuditEntry(create_record)
            API-->>FORM: 201 item
        end
    end
```

## 4. Sequence — Impor Excel

```mermaid
sequenceDiagram
    actor A as ADMIN_UTAMA
    participant UI as ImportExcelPanel
    participant API as /api/arsip/import
    participant BK as lib/backups
    participant PAR as lib/arsip-import
    participant ARS as lib/arsip
    participant DB as Supabase
    participant AUD as lib/audit

    A->>UI: Pilih .xlsx/.xls
    UI->>API: multipart/form-data
    API->>BK: saveBackupFile()
    BK-->>API: batch processing
    API->>BK: saveImportBatch()
    BK->>DB: upsert import_batches
    API->>PAR: parseExcelArchive()
    PAR-->>API: records + invalid
    API->>ARS: getArsipRecords()
    ARS->>DB: select employees
    API->>PAR: applySmartDiff()
    PAR-->>API: inserted, identical, conflicts
    loop Chunk 500
        API->>ARS: insertArsipRecordsChunk()
        ARS->>DB: upsert employees
    end
    API->>BK: saveImportBatch(completed)
    API->>AUD: writeAuditEntry(import_excel)
    API-->>UI: ringkasan batch
```

## 5. Sequence — Cetak Label SIK

```mermaid
sequenceDiagram
    actor U as Pengguna
    participant UI as LabelView
    participant SEARCH as RecordCombobox
    participant API as /api/arsip
    participant CARD as LabelSIK
    participant PRINT as window.print

    U->>SEARCH: Cari nama/NIP/bendel
    SEARCH->>API: GET arsip
    API-->>SEARCH: records
    U->>UI: Pilih pegawai
    UI->>UI: tambah queue unik
    UI->>CARD: render satu baris per pegawai
    CARD-->>UI: kartu SIAP DJPT + nomor bendel
    U->>UI: Cetak/Simpan PDF
    UI->>PRINT: window.print()
    PRINT-->>U: Dialog print Actual Size
```

## 6. Component Diagram

```mermaid
flowchart LR
    Browser[Browser / LAN Client] --> Shell[DashboardShell]
    Shell --> Dashboard[DashboardView]
    Shell --> Detail[Detail Pegawai]
    Shell --> Label[LabelView]
    Shell --> Export[ExportView]
    Shell --> Admin[AdminDataView]
    Shell --> Accounts[AccountsView]
    Shell --> Audit[AuditView]

    Dashboard --> APIArsip[/api/arsip]
    Detail --> APIFoto[/api/foto/:nip]
    Label --> APIArsip
    Export --> APIExport[/api/arsip/export]
    Admin --> APIArsip
    Accounts --> APIUsers[/api/admin/users]
    Audit --> APIAudit[/api/admin/audit]

    APIArsip --> ArsipLib[lib/arsip]
    APIExport --> ArsipLib
    APIUsers --> UsersLib[lib/users]
    APIAudit --> AuditLib[lib/audit]
    APIAudit --> BackupLib[lib/backups]

    ArsipLib --> Supabase[(Supabase/PostgreSQL)]
    UsersLib --> Supabase
    AuditLib --> Supabase
    BackupLib --> Supabase
    APIFoto --> LocalFoto[(data/foto)]
    BackupLib --> LocalBackup[(data/backups)]
    Auth[lib/auth + lib/session] --> APIArsip
    Auth --> APIUsers
    Auth --> APIAudit
```

## 7. Deployment Component

```mermaid
flowchart TB
    Client[Browser di LAN/Wi-Fi] -->|HTTP :3000| Next[Next.js Standalone Server]
    Next -->|Supabase SDK| Cloud[Supabase Cloud]
    Next -->|Supabase SDK| LocalDB[Supabase Local/Self-hosted]
    Next -->|filesystem| Data[data/session.key, data/foto, data/backups]
    Script[scripts/start-intranet.bat] -->|npm run start:lan| Next
```

Catatan: hanya satu konfigurasi DB yang aktif pada satu waktu melalui `.env.local`.

