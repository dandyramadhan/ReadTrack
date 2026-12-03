"""Konfigurasi koneksi database SQLite untuk ReadTrack."""

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# Database disimpan sebagai readtrack.db di direktori backend.
SQLALCHEMY_DATABASE_URL = "sqlite:///./readtrack.db"

# check_same_thread=False diperlukan SQLite agar bisa dipakai oleh beberapa
# request FastAPI yang berjalan di thread berbeda.
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    """Dependency FastAPI: menyediakan sesi database per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    """Membuat seluruh tabel yang terdaftar pada Base bila belum ada."""
    # Import di dalam fungsi agar model terdaftar pada Base sebelum create_all.
    import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
