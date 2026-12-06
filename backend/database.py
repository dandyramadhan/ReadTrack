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


def _migrate_password_hash_nullable() -> None:
    """Pastikan kolom users.password_hash boleh NULL pada database lama.

    SQLite tidak mendukung ALTER COLUMN, jadi tabel users dibangun ulang
    hanya ketika kolom lama masih memiliki constraint NOT NULL.
    """
    if engine.dialect.name != "sqlite":
        return

    raw = engine.raw_connection()
    try:
        cursor = raw.cursor()
        columns = cursor.execute("PRAGMA table_info(users)").fetchall()
        password_col = next(
            (col for col in columns if col[1] == "password_hash"), None
        )
        # Indeks 3 pada PRAGMA table_info adalah flag NOT NULL.
        if password_col is None or password_col[3] == 0:
            return

        cursor.execute("PRAGMA foreign_keys=OFF")
        cursor.execute(
            """
            CREATE TABLE users_new (
                id INTEGER NOT NULL,
                full_name VARCHAR(100) NOT NULL,
                email VARCHAR(255) NOT NULL,
                password_hash VARCHAR(255),
                PRIMARY KEY (id)
            )
            """
        )
        cursor.execute(
            """
            INSERT INTO users_new (id, full_name, email, password_hash)
            SELECT id, full_name, email, password_hash FROM users
            """
        )
        cursor.execute("DROP TABLE users")
        cursor.execute("ALTER TABLE users_new RENAME TO users")
        cursor.execute("CREATE INDEX ix_users_id ON users (id)")
        cursor.execute("CREATE UNIQUE INDEX ix_users_email ON users (email)")
        raw.commit()
    finally:
        try:
            cursor.execute("PRAGMA foreign_keys=ON")
        except Exception:
            pass
        raw.close()


def init_db() -> None:
    """Membuat seluruh tabel yang terdaftar pada Base bila belum ada."""
    # Import di dalam fungsi agar model terdaftar pada Base sebelum create_all.
    import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
    _migrate_password_hash_nullable()
