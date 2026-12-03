# ReadTrack (Branch: `dev`)

Panduan singkat instalasi dan menjalankan aplikasi **ReadTrack** (Python FastAPI + React Vite) di lokal.

---

## Prasyarat
Pastikan di laptop sudah terinstal:
* **Python 3**
* **Node.js**

---

## 1. Setup Awal (Cukup 1x di Awal)

Buka terminal di dalam folder proyek **`dev`**, lalu jalankan langkah berikut secara berurutan:

### Langkah 1: Tarik Kode Terbaru
```bash
git pull origin dev
```
*(Jika gagal karena konflik dengan sisa file PHP lama, jalankan `git reset --hard origin/dev` lalu ulangi perintah di atas).*

### Langkah 2: Setup Backend (Python)
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
cd ..
```

### Langkah 3: Setup Frontend (React)
```bash
cd frontend
npm install
cd ..
```

---

## 2. Cara Menjalankan Aplikasi

Buka **2 terminal terpisah** di folder proyek `dev`:

* **Terminal 1 — Jalankan Backend (Port 8000):**
  ```bash
  cd backend
  venv\Scripts\activate
  uvicorn main:app --reload
  ```
  *API Docs (Swagger):* `http://127.0.0.1:8000/docs`

* **Terminal 2 — Jalankan Frontend (Port 5173):**
  ```bash
  cd frontend
  npm run dev
  ```
  *Buka Aplikasi:* `http://localhost:5173`

---

## 3. Aturan Singkat Kolaborasi
* Selalu jalankan `git pull origin dev` sebelum mulai mengedit kode.
* Jangan meng-upload folder `venv/`, `node_modules/`, atau file `*.db` (sudah otomatis diabaikan oleh `.gitignore`).