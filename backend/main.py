"""Entry point API ReadTrack (FastAPI + SQLAlchemy + SQLite)."""

import re
import base64
import hashlib
import hmac
import os
import secrets
import time
import uuid
import cloudinary.uploader
import requests
from contextlib import asynccontextmanager
from datetime import datetime
from pathlib import Path
from typing import List, Optional

from fastapi import (
    Depends,
    FastAPI,
    File,
    Form,
    HTTPException,
    Query,
    UploadFile,
    status,
)
from dotenv import load_dotenv
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import requests
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from database import get_db, init_db
from models import Book, ReadingProgress, User, wibnow
from schemas import (
    BookOut,
    DashboardSummary,
    GoogleAuthRequest,
    PasswordChangeRequest,
    ProgressUpdate,
    ReadingProgressOut,
    TokenResponse,
    UserLogin,
    UserOut,
    UserProfileUpdate,
    UserRegister,
)

# Muat variabel environment dari backend/.env lebih awal, sebelum os.getenv.
load_dotenv()

# ---------------------------------------------------------------------------
# Konfigurasi autentikasi sederhana (tanpa dependency tambahan)
# ---------------------------------------------------------------------------
SECRET_KEY = os.getenv("READTRACK_SECRET_KEY", "readtrack-dev-secret-key-change-me")
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60  # 7 hari
PBKDF2_ITERATIONS = 260_000

# ---------------------------------------------------------------------------
# Konfigurasi penyimpanan file cover
# ---------------------------------------------------------------------------
BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = Path("/tmp/uploads") if os.getenv("VERCEL") else (BASE_DIR / "uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp"}
CONTENT_TYPE_EXTENSIONS = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/gif": ".gif",
    "image/webp": ".webp",
    "image/bmp": ".bmp",
}
VALID_STATUSES = {"Belum Dibaca", "Sedang Dibaca", "Selesai Dibaca"}
VALID_CATEGORIES = {"Self-Help", "Fiction", "Science", "History", "Technology", "Business", "General"}

# Sepuluh level pembaca. Ambang halaman pada READER_LEVELS adalah satu-satunya
# sumber kebenaran untuk perhitungan level (bukan pembagian tetap per level).
MAX_READER_LEVEL = 10

# Tabel 10 level pembaca. WAJIB tetap sinkron dengan READER_LEVELS pada
# frontend/src/utils/bookHelpers.js (nama title & rentang halaman).
READER_LEVELS = [
    {"level": 1, "title": "New Reader", "min_pages": 0, "max_pages": 249},
    {"level": 2, "title": "Casual Reader", "min_pages": 250, "max_pages": 749},
    {"level": 3, "title": "Regular Reader", "min_pages": 750, "max_pages": 1499},
    {"level": 4, "title": "Active Reader", "min_pages": 1500, "max_pages": 2999},
    {"level": 5, "title": "Book Lover", "min_pages": 3000, "max_pages": 4999},
    {"level": 6, "title": "Bookworm", "min_pages": 5000, "max_pages": 7999},
    {"level": 7, "title": "Dedicated Reader", "min_pages": 8000, "max_pages": 12499},
    {"level": 8, "title": "Senior Reader", "min_pages": 12500, "max_pages": 17999},
    {"level": 9, "title": "Master Reader", "min_pages": 18000, "max_pages": 24999},
    {"level": 10, "title": "Reading Legend", "min_pages": 25000, "max_pages": None},
]


def _to_non_negative_int(value) -> int:
    """Mengubah nilai halaman (None/string/float) menjadi integer >= 0."""
    try:
        numeric = int(value)
    except (TypeError, ValueError):
        return 0
    return max(numeric, 0)


def reading_level(total_pages_read: int) -> int:
    """Menghitung level membaca berdasarkan ambang min_pages pada tabel level.

    Memakai tabel READER_LEVELS (bukan pembagian 500 halaman) agar level yang
    tampil selalu cocok dengan rentang halaman di LevelModal. Nilai kosong
    dianggap 0 halaman (Level 1).
    """
    pages = _to_non_negative_int(total_pages_read)
    for level_info in reversed(READER_LEVELS):
        if pages >= level_info["min_pages"]:
            return level_info["level"]
    return READER_LEVELS[0]["level"]


def reading_level_title(level: int) -> str:
    """Predikat level yang ditampilkan di profil, header, dan dashboard."""
    safe_level = min(max(_to_non_negative_int(level), 1), MAX_READER_LEVEL)
    return READER_LEVELS[safe_level - 1]["title"]


def hash_password(password: str) -> str:
    """Hash password memakai PBKDF2-HMAC-SHA256 dengan salt acak."""
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt.encode("utf-8"), PBKDF2_ITERATIONS
    )
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt}${digest.hex()}"


def verify_password(password: str, password_hash: str) -> bool:
    """Memverifikasi password terhadap hash tersimpan."""
    try:
        algorithm, iterations, salt, expected = password_hash.split("$", 3)
        if algorithm != "pbkdf2_sha256":
            return False
        digest = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            salt.encode("utf-8"),
            int(iterations),
        )
        return hmac.compare_digest(digest.hex(), expected)
    except (ValueError, TypeError):
        return False


def _sign(payload: str) -> str:
    return hmac.new(SECRET_KEY.encode("utf-8"), payload.encode("utf-8"), hashlib.sha256).hexdigest()


def create_access_token(user_id: int) -> str:
    """Membuat token bertanda tangan berisi user id dan waktu kedaluwarsa."""
    expires_at = int(time.time()) + TOKEN_TTL_SECONDS
    payload = f"{user_id}:{expires_at}"
    raw = f"{payload}:{_sign(payload)}".encode("utf-8")
    return base64.urlsafe_b64encode(raw).decode("ascii")


def decode_access_token(token: str) -> int:
    """Mengembalikan user_id dari token, atau memunculkan HTTPException 401."""
    try:
        raw = base64.urlsafe_b64decode(token.encode("ascii")).decode("utf-8")
        user_id_str, expires_str, signature = raw.split(":", 2)
        payload = f"{user_id_str}:{expires_str}"
        if not hmac.compare_digest(_sign(payload), signature):
            raise ValueError("signature tidak cocok")
        if int(expires_str) < int(time.time()):
            raise ValueError("token kedaluwarsa")
        return int(user_id_str)
    except (ValueError, TypeError, UnicodeDecodeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token tidak valid atau sudah kedaluwarsa",
            headers={"WWW-Authenticate": "Bearer"},
        )


# ---------------------------------------------------------------------------
# Helper buku & file cover
# ---------------------------------------------------------------------------
def get_book_or_404(db: Session, book_id: int) -> Book:
    """Mengambil buku berdasarkan id atau memunculkan HTTPException 404."""
    book = db.query(Book).filter(Book.id == book_id).first()
    if book is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Buku tidak ditemukan",
        )
    return book


async def save_cover(file: Optional[UploadFile]) -> Optional[str]:
    """Menyimpan file cover dengan nama unik dan mengembalikan path relatifnya."""
    if file is None or not file.filename:
        return None

    content_type = (file.content_type or "").lower()
    if not content_type.startswith("image/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File cover harus berupa gambar",
        )

    suffix = Path(file.filename).suffix.lower()
    if suffix not in ALLOWED_IMAGE_EXTENSIONS:
        suffix = CONTENT_TYPE_EXTENSIONS.get(content_type, ".jpg")

    contents = await file.read()
    if not contents:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File cover kosong",
        )

    filename = f"{uuid.uuid4().hex}{suffix}"
    (UPLOAD_DIR / filename).write_bytes(contents)
    return f"/uploads/{filename}"


def delete_cover(cover_path: Optional[str]) -> None:
    """Menghapus file cover lokal jika ada (abaikan bila file tidak ditemukan)."""
    if not cover_path:
        return
    target = UPLOAD_DIR / Path(cover_path).name
    try:
        if target.is_file():
            target.unlink()
    except OSError:
        # Kegagalan menghapus file tidak boleh menggagalkan operasi database.
        pass

def normalize_isbn(raw_isbn: Optional[str]) -> Optional[str]:
    """Menghapus tanda strip/spasi dari ISBN; mengembalikan None jika kosong."""
    if not raw_isbn:
        return None
    cleaned = re.sub(r"[\s-]+", "", raw_isbn.strip()).upper()
    return cleaned or None


def map_isbn_category(raw_categories: List[str]) -> str:
    """Memetakan kategori mentah dari Google Books / Open Library ke 7 kategori ReadTrack."""
    joined = " ".join(raw_categories).lower()
    if any(k in joined for k in ("fiction", "novel", "fantasy", "romance", "literature", "manga", "comic")):
        return "Fiction"
    if any(k in joined for k in ("computer", "programming", "software", "technology", "engineering", "web", "data")):
        return "Technology"
    if any(k in joined for k in ("business", "economics", "finance", "management", "marketing", "investing")):
        return "Business"
    if any(k in joined for k in ("self-help", "psychology", "personal growth", "motivation", "habits", "productivity")):
        return "Self-Help"
    if any(k in joined for k in ("science", "physics", "biology", "chemistry", "mathematics", "astronomy")):
        return "Science"
    if any(k in joined for k in ("history", "biography", "historical", "war", "civilization")):
        return "History"
    return "General"

# ---------------------------------------------------------------------------
# Aplikasi FastAPI
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(_: FastAPI):
    """Pastikan tabel database dan folder upload tersedia saat startup."""
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    init_db()
    yield


app = FastAPI(
    title="ReadTrack API",
    description="API pencatatan dan monitoring progres membaca buku.",
    version="1.0.0",
    lifespan=lifespan,
)

frontend_url = os.getenv("FRONTEND_URL", "").strip().rstrip("/")
allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://readtrack-id.vercel.app",
]
if frontend_url and frontend_url not in allowed_origins:
    allowed_origins.append(frontend_url)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def add_upload_cache_header(request, call_next):
    response = await call_next(request)
    if request.url.path.startswith("/uploads/") and response.status_code == 200:
        response.headers["Cache-Control"] = "public, max-age=86400"
    return response

app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")


@app.get("/")
def root():
    return {"message": "ReadTrack API aktif", "docs": "/docs"}


# ---------------------------------------------------------------------------
# Autentikasi
# ---------------------------------------------------------------------------
@app.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    """Mendaftarkan akun baru dengan nama lengkap dan email unik."""
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email sudah terdaftar",
        )

    user = User(
        full_name=payload.full_name,
        email=payload.email,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@app.post("/login", response_model=TokenResponse)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    """Memverifikasi kredensial email dan mengembalikan access token."""
    user = db.query(User).filter(User.email == payload.email).first()
    # Akun Google (password_hash NULL) tidak bisa login memakai password lokal.
    if (
        user is None
        or not user.password_hash
        or not verify_password(payload.password, user.password_hash)
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email atau password salah",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return TokenResponse(
        access_token=create_access_token(user.id),
        token_type="bearer",
        user=UserOut.model_validate(user),
    )


@app.post("/auth/google", response_model=UserOut)
def google_auth(payload: GoogleAuthRequest, db: Session = Depends(get_db)):
    """Login/daftar via Google: verifikasi access token, lalu buat user bila baru."""
    try:
        response = requests.get(
            "https://www.googleapis.com/oauth2/v3/userinfo",
            headers={"Authorization": f"Bearer {payload.access_token}"},
            timeout=10,
        )
    except requests.RequestException:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Tidak dapat menghubungi layanan Google",
        )

    if response.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token Google tidak valid atau sudah kedaluwarsa",
        )

    profile = response.json()
    email = (profile.get("email") or "").strip().lower()
    full_name = (profile.get("name") or "").strip()

    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Akun Google tidak memiliki alamat email",
        )

    user = db.query(User).filter(User.email == email).first()
    if user is None:
        user = User(
            full_name=full_name or email.split("@")[0],
            email=email,
            password_hash=None,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    # Jika user sudah ada, full_name yang tersimpan (custom display name)
    # sengaja tidak ditimpa oleh nama profil Google.

    return UserOut.model_validate(user)


@app.put("/users/{user_id}/profile", response_model=UserOut)
def update_user_profile(
    user_id: int,
    payload: UserProfileUpdate,
    db: Session = Depends(get_db),
):
    """Memperbarui display name pengguna tanpa mengubah email akun."""
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User tidak ditemukan",
        )

    new_name = payload.full_name.strip()
    if not new_name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Nama lengkap tidak boleh kosong",
        )

    user.full_name = new_name
    db.commit()
    db.refresh(user)

    return UserOut.model_validate(user)


@app.put("/users/{user_id}/password")
def change_user_password(
    user_id: int,
    payload: PasswordChangeRequest,
    db: Session = Depends(get_db),
):
    """Mengganti kata sandi akun email/password dengan verifikasi password lama."""
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User tidak ditemukan",
        )

    if not user.password_hash:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Akun ini terdaftar menggunakan Google. Pengelolaan kata sandi "
                "dilakukan melalui akun Google Anda."
            ),
        )

    if not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Kata sandi saat ini tidak sesuai.",
        )

    if len(payload.new_password) < 6:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Kata sandi baru minimal terdiri dari 6 karakter.",
        )

    if payload.new_password == payload.current_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Kata sandi baru tidak boleh sama dengan kata sandi saat ini.",
        )

    if (
        payload.confirm_password is not None
        and payload.confirm_password != payload.new_password
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Konfirmasi kata sandi baru tidak cocok.",
        )

    user.password_hash = hash_password(payload.new_password)
    db.commit()
    db.refresh(user)

    return {"detail": "Kata sandi berhasil diperbarui."}


# ---------------------------------------------------------------------------
# Manajemen buku
# ---------------------------------------------------------------------------
def _extract_google_book(info: dict, clean_isbn: str) -> dict:
    """Mengubah objek volumeInfo dari Google Books menjadi format respons ReadTrack."""
    image_links = info.get("imageLinks") or {}
    cover_url = (
        image_links.get("thumbnail")
        or image_links.get("smallThumbnail")
        or None
    )
    if cover_url:
        if cover_url.startswith("http://"):
            cover_url = cover_url.replace("http://", "https://", 1)
        cover_url = cover_url.replace("&edge=curl", "")

    return {
        "isbn": clean_isbn,
        "title": (info.get("title") or "").strip(),
        "author": ", ".join(info.get("authors") or []),
        "total_pages": info.get("pageCount") or 0,
        "category": map_isbn_category(info.get("categories") or []),
        "cover_url": cover_url,
    }


def _merge_book_data(base: dict, incoming: dict) -> dict:
    """Mengisi field yang masih kosong pada base menggunakan data dari incoming."""
    if not base["title"] and incoming.get("title"):
        base["title"] = incoming["title"]
    if not base["author"] and incoming.get("author"):
        base["author"] = incoming["author"]
    if not base["total_pages"] and incoming.get("total_pages"):
        base["total_pages"] = incoming["total_pages"]
    if base["category"] == "General" and incoming.get("category") and incoming["category"] != "General":
        base["category"] = incoming["category"]
    if not base["cover_url"] and incoming.get("cover_url"):
        base["cover_url"] = incoming["cover_url"]
    return base


def _is_complete(data: dict) -> bool:
    return bool(
        data["title"]
        and data["author"]
        and data["total_pages"] > 0
        and data["cover_url"]
    )


@app.get("/books/isbn/{isbn}")
def lookup_book_by_isbn(isbn: str):
    """Mencari dan menggabungkan metadata buku berdasarkan ISBN-10 atau ISBN-13."""
    clean_isbn = normalize_isbn(isbn)
    if not clean_isbn or not re.match(r"^(\d{9}[\dX]|\d{13})$", clean_isbn):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Format ISBN tidak valid (harus 10 atau 13 digit)",
        )

    result = {
        "isbn": clean_isbn,
        "title": "",
        "author": "",
        "total_pages": 0,
        "category": "General",
        "cover_url": None,
    }

    # 1. Google Books API (pencarian spesifik ISBN)
    try:
        gb_res = requests.get(
            f"https://www.googleapis.com/books/v1/volumes?q=isbn:{clean_isbn}",
            timeout=8,
        )
        if gb_res.status_code == 200:
            for item in gb_res.json().get("items") or []:
                _merge_book_data(
                    result,
                    _extract_google_book(item.get("volumeInfo") or {}, clean_isbn),
                )
                if _is_complete(result):
                    return result
    except requests.RequestException:
        pass

    # 2. Google Books API (pencarian umum dengan verifikasi kecocokan ISBN)
    if not _is_complete(result):
        try:
            gb_broad = requests.get(
                f"https://www.googleapis.com/books/v1/volumes?q={clean_isbn}&maxResults=5",
                timeout=8,
            )
            if gb_broad.status_code == 200:
                for item in gb_broad.json().get("items") or []:
                    info = item.get("volumeInfo") or {}
                    identifiers = [
                        normalize_isbn(ident.get("identifier"))
                        for ident in (info.get("industryIdentifiers") or [])
                    ]
                    if clean_isbn in identifiers:
                        _merge_book_data(result, _extract_google_book(info, clean_isbn))
                        if _is_complete(result):
                            return result
        except requests.RequestException:
            pass

    # 3. Open Library Books API (melengkapi field yang masih kosong)
    if not _is_complete(result):
        try:
            ol_res = requests.get(
                f"https://openlibrary.org/api/books?bibkeys=ISBN:{clean_isbn}&format=json&jscmd=data",
                timeout=8,
            )
            if ol_res.status_code == 200:
                book_data = ol_res.json().get(f"ISBN:{clean_isbn}")
                if book_data:
                    authors = [
                        a.get("name", "")
                        for a in (book_data.get("authors") or [])
                        if a.get("name")
                    ]
                    subjects = [
                        s.get("name", "") if isinstance(s, dict) else str(s)
                        for s in (book_data.get("subjects") or [])
                    ]
                    cover_obj = book_data.get("cover") or {}
                    cover_url = (
                        cover_obj.get("large")
                        or cover_obj.get("medium")
                        or cover_obj.get("small")
                    )
                    _merge_book_data(
                        result,
                        {
                            "title": (book_data.get("title") or "").strip(),
                            "author": ", ".join(authors),
                            "total_pages": book_data.get("number_of_pages") or 0,
                            "category": map_isbn_category(subjects),
                            "cover_url": cover_url,
                        },
                    )
                    if _is_complete(result):
                        return result
        except requests.RequestException:
            pass

    # 4. Open Library Search API
    if not _is_complete(result):
        try:
            ol_search = requests.get(
                f"https://openlibrary.org/search.json?isbn={clean_isbn}&limit=1",
                timeout=8,
            )
            if ol_search.status_code == 200:
                docs = ol_search.json().get("docs") or []
                if docs:
                    doc = docs[0]
                    cover_id = doc.get("cover_i")
                    cover_url = (
                        f"https://covers.openlibrary.org/b/id/{cover_id}-L.jpg"
                        if cover_id
                        else None
                    )
                    _merge_book_data(
                        result,
                        {
                            "title": (doc.get("title") or "").strip(),
                            "author": ", ".join(doc.get("author_name") or []),
                            "total_pages": doc.get("number_of_pages_median") or 0,
                            "category": map_isbn_category(doc.get("subject") or []),
                            "cover_url": cover_url,
                        },
                    )
        except requests.RequestException:
            pass

    if not result["title"]:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Data buku untuk ISBN tersebut tidak ditemukan",
        )

    # 5. Cek langsung Open Library Covers API jika cover_url masih kosong
    if not result["cover_url"]:
        direct_cover = f"https://covers.openlibrary.org/b/isbn/{clean_isbn}-L.jpg"
        try:
            head_res = requests.head(
                f"{direct_cover}?default=false",
                timeout=5,
                allow_redirects=True,
            )
            if head_res.status_code == 200:
                result["cover_url"] = direct_cover
        except requests.RequestException:
            pass

    return result
    
@app.get("/books/{user_id}", response_model=List[BookOut])
def list_books(
    user_id: int,
    search: Optional[str] = Query(default=None, description="Cari pada judul atau penulis"),
    book_status: Optional[str] = Query(default=None, alias="status"),
    category: Optional[str] = Query(default=None, description="Filter kategori buku"),
    db: Session = Depends(get_db),
):
    """Mengambil daftar buku milik user, dapat difilter judul/penulis, status, dan kategori."""
    if book_status is not None and book_status not in VALID_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Status harus salah satu dari: Belum Dibaca, Sedang Dibaca, Selesai Dibaca",
        )
    if category is not None and category not in VALID_CATEGORIES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Kategori tidak valid",
        )

    query = db.query(Book).filter(Book.user_id == user_id)

    if search:
        keyword = f"%{search.strip()}%"
        clean_kw = f"%{search.strip().replace('-', '')}%"
        query = query.filter(
            or_(
                Book.title.ilike(keyword),
                Book.author.ilike(keyword),
                Book.isbn.ilike(clean_kw),
            )
        )

    if book_status is not None:
        query = query.filter(Book.status == book_status)

    if category is not None:
        query = query.filter(Book.category == category)

    books = query.order_by(Book.id.desc()).all()
    return books

@app.post("/books", response_model=BookOut, status_code=status.HTTP_201_CREATED)
async def create_book(
    user_id: int = Form(...),
    title: str = Form(...),
    total_pages: int = Form(...),
    author: str = Form(default=""),
    category: str = Form(default="General"),
    isbn: Optional[str] = Form(default=None),
    cover_url: Optional[str] = Form(default=None),
    cover_image: Optional[UploadFile] = File(default=None),
    db: Session = Depends(get_db),
):
    """Menambah buku baru beserta cover opsional."""
    owner = db.query(User).filter(User.id == user_id).first()
    if owner is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User tidak ditemukan",
        )

    title = title.strip()
    if not title:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Judul buku tidak boleh kosong",
        )
    if total_pages <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Total halaman harus lebih dari 0",
        )
    if category not in VALID_CATEGORIES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Kategori tidak valid",
        )

    cover_path = await save_cover(cover_image)
    if cover_path is None and cover_url and cover_url.strip().startswith("http"):
        cover_path = cover_url.strip()

    book = Book(
        user_id=user_id,
        title=title,
        author=author.strip(),
        category=category,
        isbn=normalize_isbn(isbn),
        total_pages=total_pages,
        current_page=0,
        status="Belum Dibaca",
        cover_image=cover_path,
    )
    db.add(book)
    db.commit()
    db.refresh(book)
    return book


@app.put("/books/{book_id}", response_model=BookOut)
async def update_book(
    book_id: int,
    title: Optional[str] = Form(default=None),
    author: Optional[str] = Form(default=None),
    category: Optional[str] = Form(default=None),
    total_pages: Optional[int] = Form(default=None),
    isbn: Optional[str] = Form(default=None),
    cover_url: Optional[str] = Form(default=None),
    cover_image: Optional[UploadFile] = File(default=None),
    db: Session = Depends(get_db),
):
    """Mengubah informasi buku, termasuk mengganti cover bila diunggah."""
    book = get_book_or_404(db, book_id)

    if title is not None:
        title = title.strip()
        if not title:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Judul buku tidak boleh kosong",
            )
        book.title = title

    if author is not None:
        book.author = author.strip()

    if category is not None:
        if category not in VALID_CATEGORIES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Kategori tidak valid",
            )
        book.category = category

    if total_pages is not None:
        if total_pages <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Total halaman harus lebih dari 0",
            )
        if total_pages < book.current_page:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Total halaman tidak boleh lebih kecil dari halaman saat ini",
            )
        book.total_pages = total_pages

    if isbn is not None:
        book.isbn = normalize_isbn(isbn)

    new_cover = await save_cover(cover_image)
    if new_cover is None and cover_url and cover_url.strip().startswith("http"):
        new_cover = cover_url.strip()

    if new_cover is not None and new_cover != book.cover_image:
        old_cover = book.cover_image
        book.cover_image = new_cover
        delete_cover(old_cover)

    db.commit()
    db.refresh(book)
    return book


@app.delete("/books/{book_id}")
def delete_book(book_id: int, db: Session = Depends(get_db)):
    """Menghapus buku, riwayat progres, dan file cover lokalnya."""
    book = get_book_or_404(db, book_id)
    cover_path = book.cover_image

    db.delete(book)
    db.commit()
    delete_cover(cover_path)

    return {"detail": "Buku berhasil dihapus"}


# ---------------------------------------------------------------------------
# Progres membaca & riwayat
# ---------------------------------------------------------------------------
@app.patch("/books/{book_id}/progress", response_model=BookOut)
def update_progress(
    book_id: int,
    payload: ProgressUpdate,
    db: Session = Depends(get_db),
):
    """Memperbarui halaman baca terkini dan mencatat riwayatnya."""
    book = get_book_or_404(db, book_id)

    if payload.current_page < 0 or payload.current_page > book.total_pages:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Halaman harus berada di antara 0 dan {book.total_pages}",
        )

    previous_page = book.current_page
    new_page = payload.current_page
    now = wibnow()

    book.current_page = new_page

    if new_page == 0:
        book.status = "Belum Dibaca"
        book.start_date = None
        book.finish_date = None
    else:
        if book.start_date is None:
            book.start_date = now
        if new_page >= book.total_pages:
            book.status = "Selesai Dibaca"
            if book.finish_date is None:
                book.finish_date = now
        else:
            book.status = "Sedang Dibaca"
            book.finish_date = None

    entry = ReadingProgress(
        book_id=book.id,
        pages_read=new_page - previous_page,
        notes=payload.notes,
        logged_at=now,
    )
    db.add(entry)
    db.commit()
    db.refresh(book)
    return book


@app.get("/books/{book_id}/history", response_model=List[ReadingProgressOut])
def book_history(book_id: int, db: Session = Depends(get_db)):
    """Mengambil riwayat pembaruan progres sebuah buku, terbaru lebih dahulu."""
    get_book_or_404(db, book_id)

    return (
        db.query(ReadingProgress)
        .filter(ReadingProgress.book_id == book_id)
        .order_by(ReadingProgress.logged_at.desc(), ReadingProgress.id.desc())
        .all()
    )


# ---------------------------------------------------------------------------
# Dashboard
# ---------------------------------------------------------------------------
@app.get("/dashboard/{user_id}", response_model=DashboardSummary)
def dashboard(user_id: int, db: Session = Depends(get_db)):
    """Mengembalikan statistik ringkas koleksi buku seorang user."""
    now = wibnow()
    month_start = datetime(now.year, now.month, 1)
    if now.month == 12:
        next_month_start = datetime(now.year + 1, 1, 1)
    else:
        next_month_start = datetime(now.year, now.month + 1, 1)

    base_query = db.query(Book).filter(Book.user_id == user_id)

    total_books = base_query.count()
    belum_dibaca = base_query.filter(Book.status == "Belum Dibaca").count()
    sedang_dibaca = base_query.filter(Book.status == "Sedang Dibaca").count()
    selesai_dibaca = base_query.filter(Book.status == "Selesai Dibaca").count()

    # Total halaman dibaca = progres akhir (current_page) per buku unik.
    # Karena current_page disimpan satu nilai per baris Book, pembaruan
    # berulang pada buku yang sama tidak menambah hitungan dua kali.
    total_pages_read = _to_non_negative_int(
        db.query(
            func.coalesce(func.sum(func.coalesce(Book.current_page, 0)), 0)
        )
        .filter(Book.user_id == user_id)
        .scalar()
    )

    books_this_month = base_query.filter(
        Book.status == "Selesai Dibaca",
        Book.finish_date.isnot(None),
        Book.finish_date >= month_start,
        Book.finish_date < next_month_start,
    ).count()

    # "Terakhir Dibaca" diambil dari buku dengan pembaruan progres paling baru,
    # lalu fallback ke buku yang paling baru mulai dibaca.
    last_entry = (
        db.query(ReadingProgress)
        .join(Book, ReadingProgress.book_id == Book.id)
        .filter(Book.user_id == user_id)
        .order_by(ReadingProgress.logged_at.desc(), ReadingProgress.id.desc())
        .first()
    )
    last_read = db.get(Book, last_entry.book_id) if last_entry is not None else None
    if last_read is None:
        last_read = (
            db.query(Book)
            .filter(Book.user_id == user_id, Book.start_date.isnot(None))
            .order_by(Book.start_date.desc(), Book.id.desc())
            .first()
        )

    completion_percentage = (
        round((selesai_dibaca / total_books) * 100, 1) if total_books > 0 else 0.0
    )
    level = reading_level(total_pages_read)

    return DashboardSummary(
        total_books=total_books,
        belum_dibaca=belum_dibaca,
        sedang_dibaca=sedang_dibaca,
        selesai_dibaca=selesai_dibaca,
        total_pages_read=total_pages_read,
        level=level,
        level_title=reading_level_title(level),
        completion_percentage=completion_percentage,
        remaining_books=max(total_books - selesai_dibaca, 0),
        books_this_month=books_this_month,
        last_read=last_read,
    )
