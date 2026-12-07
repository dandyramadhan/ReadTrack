import { API_BASE_URL } from "../api";

export const VALID_CATEGORIES = [
  "Self-Help",
  "Fiction",
  "Science",
  "History",
  "Technology",
  "Business",
  "General",
];

/**
 * Mengubah path relatif cover dari backend (mis. "/uploads/abc.jpg")
 * menjadi URL lengkap yang bisa dirender tag <img>.
 */
export function resolveCoverUrl(coverPath) {
  if (!coverPath) return "";
  if (coverPath.startsWith("blob:") || coverPath.startsWith("http")) {
    return coverPath;
  }
  return `${API_BASE_URL}${coverPath.startsWith("/") ? "" : "/"}${coverPath}`;
}

/**
 * Menyeragamkan nilai status dari backend ("Belum Dibaca" | "Sedang Dibaca" | "Selesai Dibaca")
 * menjadi kunci internal: 'not_started' | 'reading' | 'finished'
 */
export function normalizeStatus(status) {
  const val = String(status || "")
    .trim()
    .toLowerCase();
  if (val === "selesai dibaca" || val === "selesai" || val === "finished") {
    return "finished";
  }
  if (val === "sedang dibaca" || val === "reading") {
    return "reading";
  }
  return "not_started";
}

/**
 * Badge status untuk kartu Koleksi & Dashboard sesuai desain PDF
 */
export function getStatusBadge(status) {
  const norm = normalizeStatus(status);
  if (norm === "finished") {
    return { label: "Finished", className: "badge-selesai" };
  }
  if (norm === "reading") {
    return { label: "Reading", className: "badge-sedang" };
  }
  return { label: "Not started", className: "badge-belum" };
}

/**
 * Label status berbahasa Indonesia sesuai backend & halaman Detail Buku
 */
export function getStatusLabelID(status) {
  const norm = normalizeStatus(status);
  if (norm === "finished") return "Selesai Dibaca";
  if (norm === "reading") return "Sedang Dibaca";
  return "Belum Dibaca";
}

/**
 * Kelas warna badge kategori sesuai desain UI
 */
export function getCategoryBadgeClass(category) {
  const cat = String(category || "").toLowerCase();
  if (cat.includes("self")) return "badge-cat badge-cat-selfhelp";
  if (cat.includes("history")) return "badge-cat badge-cat-history";
  if (cat.includes("fiction")) return "badge-cat badge-cat-fiction";
  if (cat.includes("science")) return "badge-cat badge-cat-science";
  if (cat.includes("tech")) return "badge-cat badge-cat-tech";
  if (cat.includes("business")) return "badge-cat badge-cat-business";
  return "badge-cat badge-cat-default";
}

/**
 * Tabel 10 level pembaca. WAJIB tetap sinkron dengan READER_LEVELS pada
 * backend/main.py (nama title & rentang halaman).
 */
export const MAX_READER_LEVEL = 10;

export const READER_LEVELS = [
  { level: 1, title: "New Reader", minPages: 0, maxPages: 249 },
  { level: 2, title: "Casual Reader", minPages: 250, maxPages: 749 },
  { level: 3, title: "Regular Reader", minPages: 750, maxPages: 1499 },
  { level: 4, title: "Active Reader", minPages: 1500, maxPages: 2999 },
  { level: 5, title: "Book Lover", minPages: 3000, maxPages: 4999 },
  { level: 6, title: "Bookworm", minPages: 5000, maxPages: 7999 },
  { level: 7, title: "Dedicated Reader", minPages: 8000, maxPages: 12499 },
  { level: 8, title: "Senior Reader", minPages: 12500, maxPages: 17999 },
  { level: 9, title: "Master Reader", minPages: 18000, maxPages: 24999 },
  { level: 10, title: "Reading Legend", minPages: 25000, maxPages: null },
];

/**
 * Mengubah nilai halaman dari API (bisa null/undefined/string) menjadi
 * bilangan bulat non-negatif. Semua perhitungan level & total halaman lewat
 * fungsi ini agar nilai kosong tidak pernah menghasilkan NaN.
 */
export function toSafePageCount(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.max(Math.floor(numeric), 0);
}

/**
 * Level reader berdasarkan ambang `minPages` pada tabel READER_LEVELS.
 * Dipakai bersama oleh header, sidebar, dashboard, dan LevelModal agar
 * hasilnya selalu konsisten (tidak memakai pembagian 500 halaman yang
 * berbeda dari rentang tabel).
 */
export function getReaderLevel(totalPagesRead) {
  const pages = toSafePageCount(totalPagesRead);
  for (let index = READER_LEVELS.length - 1; index >= 0; index -= 1) {
    if (pages >= READER_LEVELS[index].minPages) {
      return READER_LEVELS[index].level;
    }
  }
  return 1;
}

/**
 * Rentang halaman yang sudah diformat, mis. "0 – 499" atau "4.500+".
 */
export function formatLevelRange(levelInfo) {
  if (!levelInfo) return "—";
  const min = Number(levelInfo.minPages || 0).toLocaleString("id-ID");
  if (levelInfo.maxPages === null || levelInfo.maxPages === undefined) {
    return `${min}+`;
  }
  const max = Number(levelInfo.maxPages).toLocaleString("id-ID");
  return `${min} – ${max}`;
}

/**
 * Predikat level sesuai fungsi reading_level_title() di main.py
 */
export function getReaderRank(level) {
  const numericLevel = Number(level);
  const safeLevel = Number.isFinite(numericLevel) ? Math.floor(numericLevel) : 1;
  const index =
    Math.min(Math.max(safeLevel, 1), MAX_READER_LEVEL) - 1;
  return READER_LEVELS[index].title;
}

/**
 * Informasi level lengkap: level saat ini, title, sisa halaman, dan progres
 * menuju level berikutnya. Pada Level 10 (level tertinggi) progres dikunci
 * 100% dan tidak ada pembagian dengan nol.
 */
export function getLevelProgress(totalPagesRead) {
  const pages = toSafePageCount(totalPagesRead);
  const level = getReaderLevel(pages);
  const current = READER_LEVELS[level - 1] || READER_LEVELS[0];
  const next = level < MAX_READER_LEVEL ? READER_LEVELS[level] : null;
  const pagesIntoLevel = Math.max(pages - current.minPages, 0);
  const levelSpan = next
    ? Math.max(next.minPages - current.minPages, 1)
    : 0;
  const progressPercent = next
    ? Math.min(100, Math.max(0, (pagesIntoLevel / levelSpan) * 100))
    : 100;
  const pagesToNext = next ? Math.max(next.minPages - pages, 0) : 0;

  return {
    level,
    title: current.title,
    current,
    next,
    pages,
    pagesToNext,
    progressPercent,
    isMaxLevel: level >= MAX_READER_LEVEL,
  };
}

/**
 * Menghitung total halaman terbaca, level, format angka, dan predikat dengan
 * prioritas data dari endpoint GET /dashboard/{user_id}. Fallback lokal hanya
 * menjumlahkan `current_page` sekali untuk setiap buku unik, sehingga update
 * progres berulang pada buku yang sama tidak dihitung dobel.
 */
export function calculateReaderMetrics(books = [], stats = null) {
  // Deduplikasi berdasarkan id buku; jika ada data ganda, data terakhir
  // dianggap sebagai progres paling baru.
  const uniqueBooksById = new Map();
  const booksWithoutId = [];

  for (const book of Array.isArray(books) ? books : []) {
    const bookId = book?.id;
    if (bookId !== null && bookId !== undefined) {
      uniqueBooksById.set(bookId, book);
    } else {
      booksWithoutId.push(book);
    }
  }

  const uniqueBooks = [...uniqueBooksById.values(), ...booksWithoutId];
  const computedPages = uniqueBooks.reduce(
    (sum, book) => sum + toSafePageCount(book?.current_page),
    0,
  );

  const statsPages = stats?.total_pages_read;
  const hasValidStatsPages =
    statsPages !== null &&
    statsPages !== undefined &&
    Number.isFinite(Number(statsPages));

  const totalPagesRead = hasValidStatsPages
    ? toSafePageCount(statsPages)
    : computedPages;

  const statsLevel = Number(stats?.level);
  const userLevel =
    Number.isFinite(statsLevel) && statsLevel >= 1
      ? Math.min(Math.floor(statsLevel), MAX_READER_LEVEL)
      : getReaderLevel(totalPagesRead);

  const statsTitle =
    typeof stats?.level_title === "string" ? stats.level_title.trim() : "";
  const rankTitle = statsTitle || getReaderRank(userLevel);
  const formattedPages = totalPagesRead.toLocaleString("id-ID");

  return {
    totalPagesRead,
    userLevel,
    formattedPages,
    rankTitle,
  };
}

/**
 * Menghitung persentase progres halaman (0 - 100)
 */
export function calculateBookProgress(currentPage, totalPages) {
  const total = Number(totalPages || 0);
  const current = Number(currentPage || 0);
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((current / total) * 100)));
}

/**
 * Memformat tanggal ke gaya ringkas Indonesia (contoh: "12 Apr 2026")
 */
export function formatDateID(dateInput) {
  if (!dateInput) return "—";
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return String(dateInput);

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
