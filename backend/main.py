"""Entry point API ReadTrack (FastAPI + SQLAlchemy + SQLite)."""

import base64
import hashlib
import hmac
import os
import secrets
import time
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from database import get_db, init_db
from models import User
from schemas import TokenResponse, UserLogin, UserOut, UserRegister

# ---------------------------------------------------------------------------
# Konfigurasi autentikasi sederhana (tanpa dependency tambahan)
# ---------------------------------------------------------------------------
SECRET_KEY = os.getenv("READTRACK_SECRET_KEY", "readtrack-dev-secret-key-change-me")
TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60  # 7 hari
PBKDF2_ITERATIONS = 260_000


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
# Aplikasi FastAPI
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(_: FastAPI):
    """Pastikan tabel database dibuat saat server pertama kali dijalankan."""
    init_db()
    yield


app = FastAPI(
    title="ReadTrack API",
    description="API pencatatan dan monitoring progres membaca buku.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"message": "ReadTrack API aktif", "docs": "/docs"}


@app.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    """Mendaftarkan akun baru dengan username unik."""
    existing = db.query(User).filter(User.username == payload.username).first()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username sudah digunakan",
        )

    user = User(
        username=payload.username,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@app.post("/login", response_model=TokenResponse)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    """Memverifikasi kredensial dan mengembalikan access token."""
    user = db.query(User).filter(User.username == payload.username).first()
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Username atau password salah",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return TokenResponse(
        access_token=create_access_token(user.id),
        token_type="bearer",
        user=UserOut.model_validate(user),
    )
