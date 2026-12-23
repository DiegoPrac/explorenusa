# Belajar ExploreNusa dari satu kasus

## Dari layar sampai database

Bayangkan kamu dan satu teman pergi selama tiga hari. Kalian ingin menandai Bromo, membagi ongkos mobil, dan membayar makan masing-masing. ExploreNusa memisahkan keputusan itu supaya satu harga kamar tidak dihitung dua kali.

1. `app/layout.tsx` menyiapkan dokumen dan metadata. `app/page.tsx` adalah komponen klien. Saat dimuat, ia meminta `GET /api/catalog` lalu menyimpan hasil di state React. Mengetik kata kunci menyaring array yang sudah dimuat. Perhatikan bedanya dengan tombol hati yang harus menyimpan data ke server.
2. `app/Map.tsx` memakai Leaflet di browser. Marker berasal dari koordinat di database. Peta latar diambil dari OpenStreetMap. Jika peta gagal dimuat, coba daftar dan periksa koneksi. Foto berasal dari `public/` dengan metadata di `lib/photos.json`. Lihat `scripts/photos.mjs` dan IMAGE_CREDITS.md sebelum mengganti gambar.
3. `app/Planner.tsx` menyimpan draf, mengubah urutan kegiatan dan menampilkan ringkasan cetak. `lib/travel.ts` menampung fungsi murni sehingga rumus bisa diuji tanpa menjalankan browser. `app/Admin.tsx` hanya mengatur tampilan pengelolaan.
4. `app/api/[action]/route.ts` memilih operasi dari alamat. Ia menerapkan pemeriksaan bersama di awal handler, tanpa file middleware terpisah. Zod menolak isian yang tidak sesuai. Prisma menerjemahkan operasi ke PostgreSQL, lalu handler mengirim JSON dan status HTTP. Layar mengambil ulang data setelah penyimpanan.
5. `prisma/schema.prisma` menjelaskan model. `prisma/migrations/` merekam perubahan SQL, sedangkan `prisma/seed.ts` mengisi kategori dan tempat dari `places.json` serta akun demo jika diaktifkan. `app/error.tsx` menangani kegagalan render dan `app/not-found.tsx` menangani alamat yang tak dikenal.

## Coba satu request lengkap

Masuk sebagai traveler. Buka DevTools → Network, tekan hati pada satu lokasi dan cari `POST /api/save`. Body berisi `{"pid":1}` jika ID tempatnya 1. Header JSON dan X-Nusa diperlukan. Server membaca cookie, memeriksa masa berlaku sesi dan mengambil identitas pemilik. Prisma melakukan upsert dengan pasangan uid dan pid. Respons sukses berisi `{"ok":true}`. Muat ulang dan cek menu Saved. Menghapus hati mengirim DELETE dengan pid yang sama.

Registrasi menyimpan hash bcrypt. Setelah login, browser memperoleh cookie HttpOnly berumur tujuh hari dan database hanya menyimpan digest token. Autentikasi menjawab siapa yang masuk. Otorisasi menjawab apakah orang itu boleh mengubah trip ini. Coba dengan dua profil browser dan data percobaan milikmu sendiri. Update dan delete trip mensyaratkan ID trip serta ID pemilik. Admin dapat memoderasi ulasan dan menonaktifkan akun biasa, sekaligus membatalkan sesi akun itu.

## Hubungan data dan algoritma

Satu User mempunyai banyak Session dan Trip. Save menghubungkan User dan Place. Review memakai pasangan kunci serupa agar satu orang hanya punya satu ulasan aktif per tempat. Category menaungi beberapa Place. Indeks Trip(uid) cocok untuk daftar perjalanan sendiri. Indeks Place(province, category) baru berguna untuk filter yang dikerjakan di database. Filter katalog sekarang berjalan di klien. Urutan kegiatan disimpan sebagai JSON agar satu draf bisa disimpan sekaligus. Jika admin menghapus tempat, periksa ulang referensi dalam draf.

Skor rekomendasi memberi 4 poin untuk kategori favorit, hingga 3 poin untuk jarak dekat memakai 3 / (1 + km / 50), 2 untuk estimasi harga yang memenuhi batas, dan rata-rata bintang dibagi 5. Jarak Haversine memakai tempat tersimpan pertama dalam urutan katalog. Pada 50 km, bonus jarak 1,5. Jika kategori cocok, rating 4 dan harga tak tersedia, totalnya 6,3. Fungsi ini berbasis aturan. Jarak garis lurus tidak memberi waktu tempuh. Ketika batas biaya diaktifkan, tempat tanpa harga terverifikasi dikeluarkan.

**Hitung manual.** Tiga hari berarti dua malam. Mobil Rp300.000, kamar Rp200.000 per malam, makan Rp50.000 per hari per orang, tiket Rp25.000 per orang, tambahan Rp50.000. Untuk dua orang, hasilnya 300.000 + 400.000 + 300.000 + 50.000 + 50.000 = Rp1.100.000 atau Rp550.000 per orang. Jika tiket dikosongkan, jumlah sementara turun menjadi Rp1.050.000 dan tiket masih harus dikonfirmasi. Tanggal, durasi dan angka contoh ini hanya untuk latihan.

## Pemeriksaan dan debugging

`tests/unit.test.tsx` memeriksa pergantian tahun, malam dan hari, komponen ringkasan, biaya kosong dan peringkat. `tests/app.spec.ts` menjalankan alur API dua akun dan browser lima ukuran. Untuk 400 cek rentang tanggal dan bentuk JSON. Untuk 401 cek sesi. Untuk 403 periksa origin, header dan peran. Jika 404 saat menyunting, periksa kepemilikan atau apakah objek sudah dihapus. Jangan menonaktifkan validasi untuk menyelesaikan error. Jika seluruh katalog kosong, periksa migrasi, seed dan koneksi database.

## Latihan bertahap

1. Ubah teks saat hasil kosong dan pastikan tombol Reset memulihkan 30 tempat di data awal.
2. Tambahkan jumlah ulasan pada halaman detail. Uji tempat tanpa ulasan.
3. Buat filter khusus tempat yang mempunyai foto. Periksa jumlah awal enam.
4. Tulis uji satu hari yang memastikan biaya kamar nol.
5. Tambah diskon transportasi untuk grup dan perbarui rumus serta tampilan.
6. Uji dua lokasi dengan jarak sama tetapi kategori berbeda. Jelaskan peringkatnya.
7. Tampilkan peringatan jika menit perjalanan sehari melebihi batas yang kamu tentukan.
8. Buat kolom catatan aksesibilitas opsional lewat migrasi Prisma di database latihan. Tambahkan validasi panjang.
9. Tambah endpoint GET tempat berdasarkan ID dengan respons 404 untuk ID yang hilang.
10. Buat uji dua akun yang memastikan seseorang tidak dapat mengubah ulasan orang lain.
11. Bandingkan rencana kueri filter provinsi dengan dan tanpa indeks pada salinan sintetis. Catat biaya tulis.
12. Tangani stop yang tempatnya dihapus admin. Beri opsi menghapus stop tanpa menghilangkan draf lain.

## Menjalankan dan merilis

Ikuti README dari folder utama. Salin `.env.example` menjadi `.env`, atur DB_PASSWORD acak dan biarkan APP_ENV=local. Untuk akun demo pilih SEED_DEMO=yes dan isi DEMO_PASSWORD berbeda. Jalankan `docker compose up --build -d`, cek `docker compose ps` lalu buka http://localhost:3000. Dockerfile membangun aplikasi. Compose menyambungkan web dan database melalui jaringan internal. `docker compose down` menghentikan layanan sambil mempertahankan volume. Jika port sibuk, selaraskan pemetaan port dan APP_ORIGIN.

Baca `.github/workflows/check.yml` dari atas. GitHub Actions membuat database pengujian, menjalankan migrasi, seed, lint, pemeriksaan tipe, tes dan build. Job containers menguji Compose secara terpisah. CI memeriksa perubahan kode. Rilis aplikasi ke layanan baru tetap terpisah. Untuk staging, lihat docs/DEPLOYMENT.md, siapkan database terpisah, HTTPS, secret manager, cadangan dan uji pemulihan. Jangan memakai akun demo di produksi.

Untuk setiap latihan, buat cabang baru, tulis hasil yang kamu harapkan, jalankan tes sebelum dan sesudah perubahan lalu jelaskan bedanya dengan kata-katamu sendiri.
