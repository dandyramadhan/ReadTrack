"""Skema Pydantic sebagai kontrak data antara backend dan frontend."""

from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, computed_field, field_validator

# Status dan kategori mengikuti label yang dipakai pada desain UI_SPEC.
BookStatus = Literal["Belum Dibaca", "Sedang Dibaca", "Selesai Dibaca"]
BookCategory = Literal["Self-Help", "Fiction", "Science", "History", "Technology", "Business", "General"]

EMAIL_PATTERN = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"


# ---------------------------------------------------------------------------
# User & Autentikasi
# ---------------------------------------------------------------------------
class UserRegister(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=255, pattern=EMAIL_PATTERN)
    password: str = Field(min_length=6, max_length=128)

    @field_validator("full_name")
    @classmethod
    def clean_full_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Nama lengkap tidak boleh kosong")
        return value

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()


class UserLogin(BaseModel):
    email: str = Field(min_length=1, max_length=255)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()


class GoogleAuthRequest(BaseModel):
    """Body untuk login/daftar memakai access token Google OAuth."""

    access_token: str = Field(min_length=1)


class UserProfileUpdate(BaseModel):
    """Body untuk memperbarui display name pengguna."""

    full_name: str = Field(min_length=1, max_length=100)


class PasswordChangeRequest(BaseModel):
    """Body untuk mengganti kata sandi akun email/password."""

    current_password: str
    new_password: str
    confirm_password: Optional[str] = None


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: str
    auth_provider: str = "email"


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
    category: BookCategory = Field(default="General")
    total_pages: int = Field(gt=0)
    current_page: int = Field(default=0, ge=0)
    status: BookStatus = Field(default="Belum Dibaca")
    cover_image: Optional[str] = Field(default=None, max_length=255)
    start_date: Optional[datetime] = None
    finish_date: Optional[datetime] = None


class BookUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    author: Optional[str] = Field(default=None, max_length=150)
    category: Optional[BookCategory] = None
    total_pages: Optional[int] = Field(default=None, gt=0)
    current_page: Optional[int] = Field(default=None, ge=0)
    status: Optional[BookStatus] = None
    cover_image: Optional[str] = Field(default=None, max_length=255)
    start_date: Optional[datetime] = None
    finish_date: Optional[datetime] = None


class BookOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    title: str
    author: str
    category: BookCategory
    total_pages: int
    current_page: int
    status: BookStatus
    isbn: Optional[str] = None
    cover_image: Optional[str] = None
    start_date: Optional[datetime] = None
    finish_date: Optional[datetime] = None
    progress_entries: List["ReadingProgressOut"] = []

    @computed_field  # type: ignore[prop-decorator]
    @property
    def progress_percentage(self) -> float:
        """Persentase progres baca, dibulatkan satu angka desimal."""
        if self.total_pages > 0:
            return round((self.current_page / self.total_pages) * 100, 1)
        return 0.0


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


class ProgressUpdate(BaseModel):
    """Body untuk memperbarui halaman baca terkini sebuah buku."""

    current_page: int
    notes: Optional[str] = Field(default=None, max_length=1000)


# ---------------------------------------------------------------------------
# Dashboard
# ---------------------------------------------------------------------------
class DashboardSummary(BaseModel):
    total_books: int
    belum_dibaca: int
    sedang_dibaca: int
    selesai_dibaca: int
    total_pages_read: int
    level: int
    level_title: str
    completion_percentage: float
    remaining_books: int
    books_this_month: int
    last_read: Optional[BookOut] = None


# Menyelesaikan referensi forward pada BookOut.progress_entries.
BookOut.model_rebuild()
