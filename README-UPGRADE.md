# AVS Academy Attendance — paket perbaikan tahap 1

## Yang diperbaiki di frontend
- Pengambilan data dashboard, kelas, siswa, sesi latihan, dan catatan absensi dari Supabase; error query ditampilkan.
- Tambah kelas dan penugasan pelatih yang sudah memiliki profil `pelatih`.
- Edit nama kelas dan penugasan pelatih.
- Tambah siswa, edit identitas, pindah kelas, ubah status aktif/nonaktif/keluar.
- Input dan edit absensi untuk tanggal latihan, default siswa yang belum ditandai adalah ALPA.
- Riwayat/repo berbasis catatan tersimpan, filter kelas/tanggal/nama.
- Ekspor CSV yang dapat dibuka di Excel dan cetak browser / simpan sebagai PDF.
- Tombol muat ulang dan tampilan responsif.

## Cara memasang
1. Simpan salinan folder proyek lama sebagai cadangan.
2. Ekstrak ZIP perbaikan.
3. Salin file `.env` lama ke folder proyek hasil ekstrak (file `.env` tidak disertakan demi keamanan).
4. Di Supabase Dashboard > SQL Editor, jalankan seluruh isi `supabase/upgrade.sql` satu kali.
5. Buka folder `avs-academy-attendance` di VS Code.
6. Jalankan `npm.cmd install`, lalu `npm.cmd run dev`.
7. Uji tambah kelas, tambah siswa, input absensi, refresh browser, lalu buka rekap.

## Membuat akun pelatih
Aplikasi menggunakan Supabase Auth. Untuk keamanan, akun Auth tidak boleh dibuat dari browser dengan service-role key. Buat akun pelatih di Supabase Dashboard > Authentication > Users > Add user, kemudian salin UUID user tersebut dan buat profilnya di SQL Editor:

```sql
insert into public.profiles (id, full_name, role)
values ('UUID_USER_DARI_AUTH', 'Nama Pelatih', 'pelatih');
```

Setelah profil dibuat, muat ulang aplikasi. Nama pelatih akan muncul di pilihan penugasan kelas.

## Batasan tahap ini
- Belum ada form pembuatan akun pelatih di aplikasi. Membuat akun dilakukan melalui Supabase Dashboard agar service-role key tidak pernah terekspos ke browser.
- Ekspor saat ini CSV kompatibel Excel; PDF dibuat melalui dialog cetak browser (Print > Save as PDF).
- Paket ini belum dapat divalidasi build di lingkungan penyusunan karena pengunduhan dependensi npm tidak selesai. Jalankan `npm.cmd install` di komputer proyek; jika terminal menampilkan error, kirimkan teks error lengkap untuk diperbaiki.
- Sebelum penggunaan produksi, uji RLS dengan akun manager dan beberapa akun pelatih berbeda.
