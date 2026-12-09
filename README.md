# AVS Academy Attendance

Starter web app absensi akademi bola voli. React + TypeScript + Vite + Supabase.

## Fitur pada versi awal
- Login email/password dengan Supabase Auth.
- Role manager dan pelatih.
- Manager melihat semua kelas; pelatih hanya melihat kelas yang ditugaskan.
- Satu pelatih dapat memiliki banyak kelas.
- Tambah kelas dan siswa.
- Absensi dibuat manual berdasarkan tanggal latihan.
- Status: HADIR, IZIN, SAKIT, ALPA.
- Riwayat sesi dan akses edit absensi yang sudah tersimpan.
- Layout responsif untuk laptop dan HP.
- Data siswa berstatus aktif/keluar/nonaktif; schema menyimpan histori siswa.

## Menjalankan
1. Install Node.js versi LTS.
2. Buat project di https://supabase.com.
3. Buka SQL Editor, jalankan seluruh isi `supabase/schema.sql`.
4. Salin `.env.example` menjadi `.env`.
5. Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dari Project Settings > API.
6. Jalankan:
   ```bash
   npm install
   npm run dev
   ```
7. Untuk build production:
   ```bash
   npm run build
   ```

## Membuat akun
1. Di Supabase > Authentication > Users, buat user manager dan user pelatih dengan email/password.
2. Salin UUID masing-masing user.
3. Jalankan SQL (ganti UUID dan nama):
   ```sql
   insert into public.profiles(id, full_name, role)
   values ('UUID-MANAGER', 'Nama Manager', 'manager');
   insert into public.profiles(id, full_name, role)
   values ('UUID-PELATIH', 'Nama Pelatih', 'pelatih');
   ```
4. Manager membuat kelas. Untuk menetapkan pelatih pada kelas, pilih `coach_id` UUID pelatih melalui SQL Editor:
   ```sql
   update public.classes
   set coach_id = 'UUID-PELATIH'
   where name = 'Kelas A';
   ```
   Satu coach boleh ditetapkan ke beberapa kelas.

## Catatan penting sebelum dipakai operasional
Ini adalah **starter/MVP tahap pertama**, bukan sistem produksi final. Saat ini UI sudah menyediakan alur dasar login, kelas, siswa, absensi, dan riwayat. Beberapa pengembangan yang perlu diselesaikan sebelum operasional penuh:
- Form manager untuk membuat akun pelatih dan menetapkan pelatih ke kelas (akun dibuat melalui Supabase Auth/admin flow yang aman).
- Statistik rekap mingguan/bulanan/tahunan yang menghitung record absensi secara akurat.
- Form edit status siswa, pindah kelas, dan tandai keluar.
- Validasi tanggal sesi, audit perubahan, ekspor Excel/PDF, serta pagination untuk ratusan/ribuan siswa.
- Review dan uji RLS dengan dua akun berbeda sebelum memasukkan data akademi sungguhan.

Jangan pernah menaruh Supabase `service_role` key di frontend. Hanya gunakan anon/publishable key.
