# ReadTrack: Aplikasi Pencatatan dan Monitoring Progres Membaca Buku

**ReadTrack** merupakan aplikasi web lintas platform (*cross-platform*) yang berfungsi untuk mencatat koleksi buku pribadi, memantau progres halaman bacaan secara harian, menyajikan grafik statistik literasi, serta memotivasi kebiasaan membaca melalui sistem gamifikasi *Reader Level*.

Dokumen ini merupakan informasi pengumpulan **Tugas 10 — Konstruksi dan Implementasi Perangkat Lunak** pada mata kuliah **Rekayasa Perangkat Lunak (RPL)**.

---

## Identitas Kelompok

* **Kelompok:** Kelompok 4
* **Kelas:** R7P — Program Studi Teknik Informatika (Universitas Indraprasta PGRI)

| No | Nama Lengkap | NPM |
| :--- | :--- | :--- |
| 1 | **Fauzi Apri Diyanarta** | `202343501334` |
| 2 | **Muhammad Dandy Ramadhan** | `202343501314` |
| 3 | **Nur Syahnita** | `202343501301` |

---

## Link

* **Aplikasi Web Live (Frontend):** https://readtrack-id.vercel.app
* **Dokumentasi API / Swagger (Backend):** https://readtrack-api.vercel.app/docs
* **Arsip Source Code & Database SQL (Google Drive):** https://drive.google.com/drive/folders/1DnGDOBvlpVZ54ijB5AZ2OhoeVEcO6_71?usp=sharing
* **Branch Kode Sumber Lengkap (GitHub):** https://github.com/dandyramadhan/ReadTrack/tree/dev

---

## Akun Demo Pengujian

* **Email:** `tester@readtrack.id`
* **Kata Sandi:** `tester123!`

---

## Metode Pengembangan Perangkat Lunak

Pengembangan aplikasi **ReadTrack** disusun berdasarkan kerangka kerja berikut:

* **Metode SDLC Waterfall:**  mencakup *Analisis Kebutuhan*, *Perancangan Sistem & Basis Data* (pemodelan diagram UML), *Konstruksi & Implementasi Kode Program*, serta *Pengujian Perangkat Lunak*.
* **Pemodelan Berorientasi Objek (*Object-Oriented Analysis and Design* / OOAD):** Perancangan struktur kelas dan relasi entitas (`User`, `Book`, `ReadingLog`) menggunakan standar UML yang diimplementasikan ke dalam model *Object-Relational Mapping* (ORM).
* **Arsitektur Client–Server Berbasis RESTful API:** Pemisahan antarmuka pengguna (*Frontend* React + Vite) dan layanan pemrosesan data (*Backend* FastAPI + PostgreSQL) melalui pertukaran data JSON yang diamankan dengan JWT dan Google OAuth 2.0.
