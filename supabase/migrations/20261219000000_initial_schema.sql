create extension if not exists pgcrypto;

create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  no_bendel text not null,
  nama text not null,
  full_name text,
  no_bendel_sort bigint generated always as
    (nullif(regexp_replace(no_bendel, '[^0-9]', '', 'g'), '')::bigint) stored,
  nip text not null default '',
  kategori text not null,
  pppk_type text,
  status_data text not null default 'lengkap',
  duplikat_nip boolean not null default false,
  catatan text not null default '',
  no_rak text,
  no_kotak text,
  photo_path text,
  last_batch_id uuid,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.employees add column if not exists full_name text;
alter table public.employees add column if not exists no_bendel_sort bigint generated always as
  (nullif(regexp_replace(no_bendel, '[^0-9]', '', 'g'), '')::bigint) stored;
alter table public.employees add column if not exists pppk_type text;
alter table public.employees add column if not exists duplikat_nip boolean not null default false;
alter table public.employees add column if not exists last_batch_id uuid;
alter table public.employees add column if not exists created_by uuid;
update public.employees
set full_name = coalesce(nullif(full_name, ''), nama)
where full_name is null or full_name = '';
alter table public.employees alter column full_name set not null;
create unique index if not exists employees_no_bendel_unique_idx
  on public.employees (no_bendel);
create index if not exists employees_no_bendel_sort_idx
  on public.employees (no_bendel_sort);
create unique index if not exists employees_no_bendel_sort_unique_idx
  on public.employees (no_bendel_sort)
  where no_bendel_sort is not null;
create index if not exists employees_full_name_search_idx
  on public.employees using gin (to_tsvector('simple', full_name));
create index if not exists employees_nip_idx on public.employees (nip);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'employees_kategori_valid'
      and conrelid = 'public.employees'::regclass
  ) then
    alter table public.employees add constraint employees_kategori_valid
      check (kategori in ('PNS', 'PPPK', 'LAINNYA'));
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'employees_pppk_type_valid'
      and conrelid = 'public.employees'::regclass
  ) then
    alter table public.employees add constraint employees_pppk_type_valid
      check (pppk_type is null or pppk_type in ('PENUH_WAKTU', 'PARUH_WAKTU'));
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'employees_status_data_valid'
      and conrelid = 'public.employees'::regclass
  ) then
    alter table public.employees add constraint employees_status_data_valid
      check (status_data in ('lengkap', 'tanpa_nip', 'perlu_cek'));
  end if;
end
$$;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  full_name text not null,
  role text not null check (role in ('ADMIN_UTAMA', 'USER')),
  password_hash text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.users add column if not exists is_active boolean not null default true;

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  username text not null default '',
  action text not null,
  target_table text not null,
  target_id text,
  detail jsonb not null default '{}'::jsonb,
  user_id uuid
);
alter table public.audit_logs add column if not exists username text not null default '';

create table if not exists public.import_batches (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  backup_path text not null default '',
  total_rows integer not null default 0,
  inserted_rows integer not null default 0,
  skipped_rows integer not null default 0,
  uploaded_by uuid,
  created_at timestamptz not null default now(),
  original_name text not null default '',
  imported_at timestamptz not null default now(),
  imported_by text not null default '',
  added integer not null default 0,
  identical integer not null default 0,
  conflicts integer not null default 0,
  invalid integer not null default 0,
  status text not null default 'completed',
  error text
);
alter table public.import_batches add column if not exists original_name text not null default '';
alter table public.import_batches add column if not exists imported_at timestamptz not null default now();
alter table public.import_batches add column if not exists imported_by text not null default '';
alter table public.import_batches add column if not exists added integer not null default 0;
alter table public.import_batches add column if not exists identical integer not null default 0;
alter table public.import_batches add column if not exists conflicts integer not null default 0;
alter table public.import_batches add column if not exists invalid integer not null default 0;
alter table public.import_batches add column if not exists status text not null default 'completed';
alter table public.import_batches add column if not exists error text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'import_batches_status_valid'
      and conrelid = 'public.import_batches'::regclass
  ) then
    alter table public.import_batches add constraint import_batches_status_valid
      check (status in ('processing', 'completed', 'failed'));
  end if;
end
$$;

create table if not exists public.migration_markers (
  key text primary key,
  completed_at timestamptz not null default now()
);

alter table public.employees enable row level security;
alter table public.users enable row level security;
alter table public.audit_logs enable row level security;
alter table public.import_batches enable row level security;
alter table public.migration_markers enable row level security;

revoke all on public.employees, public.users, public.audit_logs, public.import_batches
  from anon, authenticated;
revoke all on public.migration_markers from anon, authenticated;
grant all on public.employees, public.users, public.audit_logs, public.import_batches
  to service_role;
grant all on public.migration_markers to service_role;
