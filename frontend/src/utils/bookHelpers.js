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
export const PAGES_PER_LEVEL = 500;
export const MAX_READER_LEVEL = 10;

export const READER_LEVELS = [
  {level: 1, title: "New Reader", minPages: 0, maxPages: 249},
  {level: 2, title: "Casual Reader", minPages: 250, maxPages: 749},
  {level: 3, title: "Regular Reader", minPages: 750, maxPages: 1499},
  {level: 4, title: "Active Reader", minPages: 1500, maxPages: 2999},
  {level: 5, title: "Book Lover", minPages: 3000, maxPages: 4999},
  {level: 6, title: "Bookworm", minPages: 5000, maxPages: 7999},
  {level: 7, title: "Dedicated Reader", minPages: 8000, maxPages: 11499},
  {level: 8, title: "Senior Reader", minPages: 12500, maxPages: 17999},
  {level: 9, title: "Master Reader", minPages: 18000, maxPages: 24999},
  {level: 10, title: "Reading Legend", minPages: 25000, maxPages: null},
];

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
  const index = Math.min(Math.max(Number(level) || 1, 1), MAX_READER_LEVEL) - 1;
  return READER_LEVELS[index].title;
}

/**
 * Informasi level lengkap: level saat ini, title, sisa halaman, dan progres
 * menuju level berikutnya.
 */
export function getLevelProgress(totalPagesRead) {
  const pages = Math.max(Number(totalPagesRead) || 0, 0);
  const level = Math.min(
    Math.floor(pages / PAGES_PER_LEVEL) + 1,
    MAX_READER_LEVEL,
  );
  const current = READER_LEVELS[level - 1];
  const next = level < MAX_READER_LEVEL ? READER_LEVELS[level] : null;
  const pagesIntoLevel = pages - current.minPages;
  const levelSpan = next ? next.minPages - current.minPages : PAGES_PER_LEVEL;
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
 * Menghitung total halaman terbaca, level (500 hal/level, maksimal 10), format
 * angka, dan predikat dengan prioritas data dari endpoint GET /dashboard/{user_id}.
 */
export function calculateReaderMetrics(books = [], stats = null) {
  const computedPages = books.reduce(
    (sum, book) => sum + Number(book.current_page || 0),
    0,
  );

  const totalPagesRead =
    stats?.total_pages_read !== undefined
      ? Number(stats.total_pages_read)
      : computedPages;

  const userLevel =
    stats?.level !== undefined
      ? Math.min(Number(stats.level), MAX_READER_LEVEL)
      : Math.min(
          Math.floor(Math.max(totalPagesRead, 0) / PAGES_PER_LEVEL) + 1,
          MAX_READER_LEVEL,
        );

  const rankTitle = stats?.level_title || getReaderRank(userLevel);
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
