"""Model SQLAlchemy untuk ReadTrack.

Tabel:
- User             : akun pengguna
- Book             : buku milik pengguna beserta progres membacanya
- ReadingProgress  : riwayat pembaruan halaman baca pada sebuah buku
"""

from datetime import datetime, timedelta, timezone

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from database import Base

# Waktu Indonesia Barat (UTC+7). Indonesia tidak menerapkan DST sehingga
# offset tetap aman dipakai tanpa dependency tambahan seperti tzdata.
WIB = timezone(timedelta(hours=7), "WIB")


def wibnow() -> datetime:
    """Waktu WIB tanpa timezone agar konsisten saat disimpan di SQLite."""
    return datetime.now(WIB).replace(tzinfo=None)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    # Boleh NULL untuk akun yang mendaftar lewat Google (tanpa password lokal).
    password_hash = Column(String(255), nullable=True)

    @property
    def auth_provider(self) -> str:
        """Menandai akun Google (tanpa password lokal) vs email/password."""
        return "google" if not self.password_hash else "email"

    books = relationship(
        "Book",
        back_populates="owner",
        cascade="all, delete-orphan",
    )


class Book(Base):
    __tablename__ = "books"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title = Column(String(200), nullable=False)
    author = Column(String(150), nullable=False, default="")
    isbn = Column(String(20), nullable=True, index=True)
    category = Column(String(50), nullable=False, default="General")
    total_pages = Column(Integer, nullable=False, default=0)
    current_page = Column(Integer, nullable=False, default=0)
    status = Column(String(30), nullable=False, default="Belum Dibaca")
    cover_image = Column(String(255), nullable=True)
    start_date = Column(DateTime, nullable=True)
    finish_date = Column(DateTime, nullable=True)

    owner = relationship("User", back_populates="books")
    progress_entries = relationship(
        "ReadingProgress",
        back_populates="book",
        cascade="all, delete-orphan",
        order_by="ReadingProgress.logged_at",
    )


class ReadingProgress(Base):
    __tablename__ = "reading_progress"

    id = Column(Integer, primary_key=True, index=True)
    book_id = Column(
        Integer,
        ForeignKey("books.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    pages_read = Column(Integer, nullable=False, default=0)
    notes = Column(String(1000), nullable=True)
    logged_at = Column(DateTime, nullable=False, default=wibnow)

    book = relationship("Book", back_populates="progress_entries")
