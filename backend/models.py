"""Model SQLAlchemy untuk ReadTrack.

Tabel:
- User             : akun pengguna
- Book             : buku milik pengguna beserta progres membacanya
- ReadingProgress  : riwayat pembaruan halaman baca pada sebuah buku
"""

from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from database import Base


def utcnow() -> datetime:
    """Waktu UTC tanpa timezone agar konsisten saat disimpan di SQLite."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)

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
    total_pages = Column(Integer, nullable=False, default=0)
    current_page = Column(Integer, nullable=False, default=0)
    status = Column(String(30), nullable=False, default="Belum")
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
    notes = Column(Text, nullable=True)
    logged_at = Column(DateTime, nullable=False, default=utcnow)

    book = relationship("Book", back_populates="progress_entries")
