"""Skema Pydantic sebagai kontrak data antara backend dan frontend."""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


# ---------------------------------------------------------------------------
# User & Autentikasi
# ---------------------------------------------------------------------------
class UserRegister(BaseModel):
    username: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=6, max_length=128)


class UserLogin(BaseModel):
    username: str = Field(min_length=1, max_length=50)
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------------------------------------------------------------------------
# Buku
# ---------------------------------------------------------------------------
class BookCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    author: str = Field(default="", max_length=150)
    total_pages: int = Field(gt=0)
    current_page: int = Field(default=0, ge=0)
    status: str = Field(default="Belum", max_length=30)
    start_date: Optional[datetime] = None
    finish_date: Optional[datetime] = None


class BookUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    author: Optional[str] = Field(default=None, max_length=150)
    total_pages: Optional[int] = Field(default=None, gt=0)
    current_page: Optional[int] = Field(default=None, ge=0)
    status: Optional[str] = Field(default=None, max_length=30)
    start_date: Optional[datetime] = None
    finish_date: Optional[datetime] = None


class BookOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    title: str
    author: str
    total_pages: int
    current_page: int
    status: str
    start_date: Optional[datetime] = None
    finish_date: Optional[datetime] = None
    progress_entries: List["ReadingProgressOut"] = []


# ---------------------------------------------------------------------------
# Riwayat progres membaca
# ---------------------------------------------------------------------------
class ReadingProgressCreate(BaseModel):
    pages_read: int = Field(gt=0, description="Jumlah halaman yang dibaca pada sesi ini")
    notes: Optional[str] = Field(default=None, max_length=1000)


class ReadingProgressOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    book_id: int
    pages_read: int
    notes: Optional[str] = None
    logged_at: datetime


# Menyelesaikan referensi forward pada BookOut.progress_entries.
BookOut.model_rebuild()
