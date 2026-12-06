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
 * Predikat level sesuai fungsi reading_level_title() di main.py
 */
export function getReaderRank(level) {
  if (level <= 2) return "Pembaca Pemula";
  if (level <= 5) return "Pembaca Aktif";
  return "Pembaca Setia";
}

/**
 * Menghitung total halaman terbaca, level (500 hal/level), format angka, dan predikat
 * dengan prioritas data dari endpoint GET /dashboard/{user_id}.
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
      ? Number(stats.level)
      : Math.floor(Math.max(totalPagesRead, 0) / 500) + 1;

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
