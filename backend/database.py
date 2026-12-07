"""Konfigurasi koneksi database (PostgreSQL Neon / SQLite lokal) untuk ReadTrack."""

import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

load_dotenv()

# Jika DATABASE_URL tidak diset di .env, otomatis fallback ke SQLite lokal.
SQLALCHEMY_DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./readtrack.db")

if SQLALCHEMY_DATABASE_URL.startswith("postgres://"):
    SQLALCHEMY_DATABASE_URL = SQLALCHEMY_DATABASE_URL.replace("postgres://", "postgresql://", 1)

is_sqlite = SQLALCHEMY_DATABASE_URL.startswith("sqlite")
connect_args = {"check_same_thread": False} if is_sqlite else {}

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args=connect_args,
    pool_pre_ping=True,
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
    """Pastikan kolom users.password_hash boleh NULL pada database SQLite lama."""
    if engine.dialect.name != "sqlite":
        return

    raw = engine.raw_connection()
    try:
        cursor = raw.cursor()
        columns = cursor.execute("PRAGMA table_info(users)").fetchall()
        password_col = next(
            (col for col in columns if col[1] == "password_hash"), None
        )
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


def _migrate_books_isbn_column() -> None:
    """Tambahkan kolom books.isbn pada database SQLite lama bila belum ada."""
    if engine.dialect.name != "sqlite":
        return

    raw = engine.raw_connection()
    try:
        cursor = raw.cursor()
        columns = cursor.execute("PRAGMA table_info(books)").fetchall()
        if not columns:
            return
        if not any(col[1] == "isbn" for col in columns):
            cursor.execute("ALTER TABLE books ADD COLUMN isbn VARCHAR(20)")
            cursor.execute("CREATE INDEX IF NOT EXISTS ix_books_isbn ON books (isbn)")
            raw.commit()
    finally:
        raw.close()


def init_db() -> None:
    """Membuat seluruh tabel yang terdaftar pada Base bila belum ada."""
    import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
    _migrate_password_hash_nullable()
    _migrate_books_isbn_column()