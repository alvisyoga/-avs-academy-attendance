-- AVS Academy Attendance upgrade: jalankan sekali di Supabase SQL Editor.
-- Tidak menghapus data yang sudah ada.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles, public.classes, public.students, public.attendance_sessions, public.attendance_records to authenticated;

-- Pastikan manager dapat membaca daftar profil pelatih dan mengelola kelas.
drop policy if exists "profiles read own or manager" on public.profiles;
create policy "profiles read own or manager" on public.profiles for select to authenticated using (id=auth.uid() or public.is_manager());
drop policy if exists "manager manage profiles" on public.profiles;
create policy "manager manage profiles" on public.profiles for all to authenticated using (public.is_manager()) with check (public.is_manager());

drop policy if exists "class read assigned" on public.classes;
create policy "class read assigned" on public.classes for select to authenticated using (public.is_manager() or coach_id=auth.uid());
drop policy if exists "manager manage classes" on public.classes;
create policy "manager manage classes" on public.classes for all to authenticated using (public.is_manager()) with check (public.is_manager());

drop policy if exists "students read assigned" on public.students;
create policy "students read assigned" on public.students for select to authenticated using (public.is_manager() or public.coaches_class(class_id));
drop policy if exists "students manage assigned" on public.students;
create policy "students manage assigned" on public.students for all to authenticated using (public.is_manager() or public.coaches_class(class_id)) with check (public.is_manager() or public.coaches_class(class_id));

drop policy if exists "sessions read assigned" on public.attendance_sessions;
create policy "sessions read assigned" on public.attendance_sessions for select to authenticated using (public.is_manager() or public.coaches_class(class_id));
drop policy if exists "sessions manage assigned" on public.attendance_sessions;
create policy "sessions manage assigned" on public.attendance_sessions for all to authenticated using (public.is_manager() or public.coaches_class(class_id)) with check (public.is_manager() or public.coaches_class(class_id));

drop policy if exists "records read assigned" on public.attendance_records;
create policy "records read assigned" on public.attendance_records for select to authenticated using (public.is_manager() or exists(select 1 from public.attendance_sessions a where a.id=session_id and public.coaches_class(a.class_id)));
drop policy if exists "records manage assigned" on public.attendance_records;
create policy "records manage assigned" on public.attendance_records for all to authenticated using (public.is_manager() or exists(select 1 from public.attendance_sessions a where a.id=session_id and public.coaches_class(a.class_id))) with check (public.is_manager() or exists(select 1 from public.attendance_sessions a where a.id=session_id and public.coaches_class(a.class_id)));
