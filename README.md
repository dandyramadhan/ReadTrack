# 📚 ReadTrack

Aplikasi berbasis web untuk mencatat koleksi buku, memantau progres halaman yang dibaca, dan melacak riwayat aktivitas membaca secara terstruktur. Proyek ini dikembangkan untuk memenuhi tugas mata kuliah **Rekayasa Perangkat Lunak (RPL)** pada Program Studi Teknik Informatika, **Universitas Indraprasta PGRI**.

---

## 👥 Anggota Kelompok (Kelompok 4 — Kelas R7P)

| No | Nama Anggota | NPM |
| :--- | :--- | :--- |
| 1 | Fauzi Apri Diyanarta | 202343501334 |
| 2 | Muhammad Dandy Ramadhan | 202343501314 |
| 3 | Nur Syahnita | 202343501301 |

---

## ✨ Fitur Utama

1. **Autentikasi Ganda & Keamanan Akun:**
   * Registrasi dan masuk menggunakan Email & Kata Sandi (dengan *password hashing*).
   * Masuk instan menggunakan **Google OAuth 2.0** disertai pemberitahuan transparansi privasi pengguna.
   * Fitur ubah nama tampilan (*display name*) dan **Ganti Kata Sandi** dengan validasi keamanan.
2. **Manajemen Koleksi Buku:**
   * Tambah buku secara otomatis melalui nomor **ISBN** maupun input manual.
   * Unggah gambar sampul buku langsung dari perangkat ke **Cloudinary**.
   * Filter status bacaan (*Semua*, *Sedang Dibaca*, *Selesai*, *Ingin Dibaca*) dan pencarian judul/penulis secara *real-time*.
3. **Pelacakan Progres & 10 Tingkatan Reader Level:**
   * Pembaruan halaman terakhir yang dibaca beserta kalkulasi persentase progres otomatis.
   * Sistem gamifikasi **10 Reader Level** (mulai dari *New Reader* hingga *Reading Legend* pada `25.001+` halaman) dan grafik ringkasan aktivitas membaca.
4. **Antarmuka Lintas Perangkat (Cross-Platform):**
   * Tampilan desktop penuh serta antarmuka mobile adaptif (`<= 768px`) dilengkapi *Bottom Navigation Bar*, kartu highlight, dan grid buku 2 kolom.

---

## 🛠️ Arsitektur & Teknologi

* **Frontend:** React 18, Vite, CSS3 Responsif (Desktop, Tablet, & Mobile Bottom Navigation), serta `@react-oauth/google`
* **Backend:** Python 3.11+, FastAPI, SQLAlchemy ORM, Pydantic, Uvicorn
* **Database:** PostgreSQL (Neon Serverless) untuk produksi & SQLite sebagai *fallback* lokal
* **Penyimpanan Media:** Cloudinary API untuk unggah gambar sampul buku & Open Library / Google Books API untuk pencarian otomatis via ISBN
* **Deployment:** Vercel (Serverless Frontend & Backend)

---
