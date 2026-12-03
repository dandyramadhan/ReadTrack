# Project: ReadTrack (Aplikasi Pencatatan dan Monitoring Progress Membaca Buku Berbasis Web - Tugas RPL)

## Tech Stack Wajib
- Backend: Python 3 + FastAPI + SQLAlchemy + SQLite (`readtrack.db`).
- Frontend: React (Vite) + Standard CSS (CSS Variables di `src/index.css`) + `fetch()` API.
- Desain: Clean, modern, minimalist 2D flat UI dengan font sans-serif (Inter / Roboto).

## Aturan Penulisan Kode
1. Pisahkan UI menjadi komponen kecil di `frontend/src/components/`.
2. Gunakan CSS murni (CSS Variables di `src/index.css` dan file `.css` per komponen). DILARANG menginstal Tailwind CSS, Bootstrap, Material UI, atau state management tambahan (Redux/Zustand).
3. Aktifkan CORS di FastAPI untuk origin `http://localhost:5173`.
4. Selalu gunakan Pydantic schemas di backend sebagai kontrak data ke frontend.
5. Jangan ubah struktur folder utama tanpa instruksi eksplisit.