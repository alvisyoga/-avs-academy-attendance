-- AVS Academy Attendance: jalankan sekali di Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('manager','pelatih')),
  created_at timestamptz not null default now()
);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  coach_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  student_no text,
  full_name text not null,
  class_id uuid references public.classes(id) on delete set null,
  status text not null default 'aktif' check (status in ('aktif','keluar','nonaktif')),
  joined_on date default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete restrict,
  training_date date not null,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  unique(class_id, training_date)
);

create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.attendance_sessions(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete restrict,
  status text not null check (status in ('HADIR','IZIN','SAKIT','ALPA')),
  created_at timestamptz not null default now(),
  unique(session_id, student_id)
);

create or replace function public.is_manager()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='manager') $$;

create or replace function public.coaches_class(target_class uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.classes where id=target_class and coach_id=auth.uid()) $$;

alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.students enable row level security;
alter table public.attendance_sessions enable row level security;
alter table public.attendance_records enable row level security;

drop policy if exists "profiles read own or manager" on public.profiles;
create policy "profiles read own or manager" on public.profiles for select to authenticated using (id=auth.uid() or public.is_manager());
drop policy if exists "manager manage profiles" on public.profiles;
create policy "manager manage profiles" on public.profiles for all to authenticated using (public.is_manager()) with check (public.is_manager());

drop policy if exists "class read assigned" on public.classes;
create policy "class read assigned" on public.classes for select to authenticated using (public.is_manager() or coach_id=auth.uid());
drop policy if exists "manager manage classes" on public.classes;
create policy "manager manage classes" on public.classes for all to authenticated using (public.is_manager()) with check (public.is_manager());
drop policy if exists "coach create own class" on public.classes;
create policy "coach create own class" on public.classes for insert to authenticated with check (coach_id=auth.uid());

drop policy if exists "students read assigned" on public.students;
create policy "students read assigned" on public.students for select to authenticated using (public.is_manager() or public.coaches_class(class_id));
drop policy if exists "students manage assigned" on public.students;
create policy "students manage assigned" on public.students for all to authenticated using (public.is_manager() or public.coaches_class(class_id)) with check (public.is_manager() or public.coaches_class(class_id));

drop policy if exists "sessions read assigned" on public.attendance_sessions;
create policy "sessions read assigned" on public.attendance_sessions for select to authenticated using (public.is_manager() or public.coaches_class(class_id));
drop policy if exists "sessions manage assigned" on public.attendance_sessions;
create policy "sessions manage assigned" on public.attendance_sessions for all to authenticated using (public.is_manager() or public.coaches_class(class_id)) with check (public.is_manager() or public.coaches_class(class_id));

drop policy if exists "records read assigned" on public.attendance_records;
create policy "records read assigned" on public.attendance_records for select to authenticated using (
 public.is_manager() or exists(select 1 from public.attendance_sessions a where a.id=session_id and public.coaches_class(a.class_id))
);
drop policy if exists "records manage assigned" on public.attendance_records;
create policy "records manage assigned" on public.attendance_records for all to authenticated using (
 public.is_manager() or exists(select 1 from public.attendance_sessions a where a.id=session_id and public.coaches_class(a.class_id))
) with check (
 public.is_manager() or exists(select 1 from public.attendance_sessions a where a.id=session_id and public.coaches_class(a.class_id))
);

-- Membuat profil setelah akun dibuat:
-- insert into public.profiles(id, full_name, role)
-- values ('UUID_DARI_AUTH_USERS', 'Nama Manager', 'manager');
-- Buat akun pelatih dari Authentication > Users, lalu insert profil role 'pelatih'.
