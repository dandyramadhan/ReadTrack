import React, { useMemo, useState } from "react";
import BookCover from "../components/BookCover";
import { ICONS } from "../utils/icons";
import {
  calculateBookProgress,
  calculateReaderMetrics,
  getLevelProgress,
  getStatusBadge,
  normalizeStatus,
  toSafePageCount,
} from "../utils/bookHelpers";
import "./MobileHomePage.css";

const STATUS_FILTERS = [
  { id: "all", label: "Semua" },
  { id: "not_started", label: "Belum Dibaca" },
  { id: "reading", label: "Sedang Dibaca" },
  { id: "finished", label: "Selesai" },
];

function formatNumber(value) {
  return toSafePageCount(value).toLocaleString("id-ID");
}

export default function MobileHomePage({
  user,
  books = [],
  stats = null,
  metrics: externalMetrics,
  loading = false,
  onSelectBook,
  onUpdateProgress,
  onNavigate,
  onOpenAddModal,
  onOpenLevelModal,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const metrics = useMemo(
    () => externalMetrics || calculateReaderMetrics(books, stats),
    [externalMetrics, books, stats],
  );

  const totalBooks = stats?.total_books ?? books.length;
  const finishedCount =
    stats?.selesai_dibaca ??
    books.filter((book) => normalizeStatus(book.status) === "finished").length;
  const readingCount =
    stats?.sedang_dibaca ??
    books.filter((book) => normalizeStatus(book.status) === "reading").length;
  const notStartedCount =
    stats?.belum_dibaca ??
    books.filter((book) => normalizeStatus(book.status) === "not_started")
      .length;

  const annualPercent =
    Number.isFinite(Number(stats?.completion_percentage))
      ? Math.min(100, Math.max(0, Math.round(Number(stats.completion_percentage))))
      : totalBooks > 0
        ? Math.round((finishedCount / totalBooks) * 100)
        : 0;

  const levelProgress = getLevelProgress(metrics.totalPagesRead);

  const activeBook =
    books.find((book) => normalizeStatus(book.status) === "reading") ||
    stats?.last_read ||
    books[0] ||
    null;

  const activeBookPercent = activeBook
    ? calculateBookProgress(activeBook.current_page, activeBook.total_pages)
    : 0;

  const filteredBooks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return books.filter((book) => {
      const matchesQuery =
        !query ||
        String(book.title || "")
          .toLowerCase()
          .includes(query) ||
        String(book.author || "")
          .toLowerCase()
          .includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        normalizeStatus(book.status) === statusFilter;

      return matchesQuery && matchesStatus;
    });
  }, [books, searchQuery, statusFilter]);

  const userName = user?.full_name || "Pembaca";

  return (
    <div className="mhome-page">
      <div className="mhome-greeting">
        <p className="mhome-greeting-eyebrow">Selamat datang kembali</p>
        <h1 className="mhome-greeting-title">Hai, {userName}!</h1>
      </div>

      {/* Kartu highlight level + buku aktif */}
      <section className="card mhome-highlight" aria-label="Ringkasan membaca">
        <div className="mhome-highlight-top">
          <div>
            <span className="mhome-level-pill">
              Level {metrics.userLevel} &bull; {metrics.rankTitle}
            </span>
            <p className="mhome-total-pages">
              {metrics.formattedPages} halaman terbaca
            </p>
          </div>
          <button
            type="button"
            className="mhome-level-link"
            onClick={onOpenLevelModal}>
            Detail
          </button>
        </div>

        <div className="mhome-level-progress">
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${levelProgress.progressPercent}%` }}
            />
          </div>
          <div className="mhome-level-meta">
            <span>{Math.round(levelProgress.progressPercent)}% level selesai</span>
            <span>
              {levelProgress.isMaxLevel
                ? "Level tertinggi"
                : `${formatNumber(levelProgress.pagesToNext)} halaman lagi`}
            </span>
          </div>
        </div>

        {activeBook ? (
          <div className="mhome-active-book">
            <div className="mhome-active-cover">
              <BookCover
                book={activeBook}
                title={activeBook.title}
                author={activeBook.author}
                category={activeBook.category}
                coverImage={activeBook.cover_image}
                cover_image={activeBook.cover_image}
                size="sm"
              />
            </div>

            <div className="mhome-active-copy">
              <span className="mhome-active-label">Sedang dibaca</span>
              <h2 className="mhome-active-title">{activeBook.title}</h2>
              <p className="mhome-active-author">
                {activeBook.author || "Penulis tidak diketahui"}
              </p>
              <div className="mhome-active-progress">
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${activeBookPercent}%` }}
                  />
                </div>
                <span>
                  {toSafePageCount(activeBook.current_page)} /{" "}
                  {toSafePageCount(activeBook.total_pages)} hal &bull;{" "}
                  {activeBookPercent}%
                </span>
              </div>
            </div>

            <button
              type="button"
              className="mhome-update-btn"
              onClick={() =>
                onUpdateProgress
                  ? onUpdateProgress(activeBook)
                  : onSelectBook?.(activeBook)
              }>
              Update Progres
            </button>
          </div>
        ) : (
          <div className="mhome-empty-active">
            <p>Belum ada buku yang sedang dibaca.</p>
            <button
              type="button"
              className="btn-primary"
              onClick={onOpenAddModal}>
              + Tambah Buku
            </button>
          </div>
        )}
      </section>

      <div className="mhome-search">
        <img
          src={ICONS.search}
          alt=""
          className="rt-icon rt-icon-sm mhome-search-icon"
          aria-hidden="true"
        />
        <input
          type="text"
          className="form-input mhome-search-input"
          placeholder="Cari judul atau penulis..."
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          aria-label="Cari buku"
        />
        {searchQuery && (
          <button
            type="button"
            className="mhome-search-clear"
            onClick={() => setSearchQuery("")}
            aria-label="Hapus pencarian">
            &times;
          </button>
        )}
      </div>

      <div
        className="mhome-filter-pills"
        role="group"
        aria-label="Filter status bacaan">
        {STATUS_FILTERS.map((filter) => (
          <button
            key={filter.id}
            type="button"
            className={`mhome-filter-pill ${
              statusFilter === filter.id ? "active" : ""
            }`}
            onClick={() => setStatusFilter(filter.id)}
            aria-pressed={statusFilter === filter.id}>
            {filter.label}
          </button>
        ))}
      </div>

      <section className="mhome-stat-grid" aria-label="Ringkasan statistik">
        <article className="card mhome-stat-card">
          <span className="mhome-stat-value">{totalBooks}</span>
          <span className="mhome-stat-label">Total Buku</span>
        </article>
        <article className="card mhome-stat-card">
          <span className="mhome-stat-value">{readingCount}</span>
          <span className="mhome-stat-label">Sedang Dibaca</span>
        </article>
        <article className="card mhome-stat-card">
          <span className="mhome-stat-value">{finishedCount}</span>
          <span className="mhome-stat-label">Selesai</span>
        </article>
        <article className="card mhome-stat-card">
          <span className="mhome-stat-value">{notStartedCount}</span>
          <span className="mhome-stat-label">Belum Dibaca</span>
        </article>
      </section>

      <section className="card mhome-annual-card" aria-label="Progres tahunan">
        <div className="mhome-annual-top">
          <div>
            <h2 className="mhome-section-title">Progres Tahunan</h2>
            <p className="mhome-section-subtitle">
              {finishedCount} dari {totalBooks} buku selesai
            </p>
          </div>
          <span className="mhome-annual-percent">{annualPercent}%</span>
        </div>
        <div className="progress-track mhome-annual-track">
          <div
            className="progress-fill"
            style={{ width: `${annualPercent}%` }}
          />
        </div>
      </section>

      <div className="mhome-quick-links">
        <button type="button" onClick={() => onNavigate?.("reading")}>
          Sedang Dibaca <span aria-hidden="true">&rarr;</span>
        </button>
        <button type="button" onClick={() => onNavigate?.("history")}>
          Riwayat <span aria-hidden="true">&rarr;</span>
        </button>
        <button type="button" onClick={() => onNavigate?.("guide")}>
          Panduan <span aria-hidden="true">&rarr;</span>
        </button>
      </div>

      <div className="mhome-section-head">
        <h2 className="mhome-section-title">Daftar Buku</h2>
        <button
          type="button"
          className="mhome-section-link"
          onClick={() => onNavigate?.("collection")}>
          Lihat semua
        </button>
      </div>

      {loading ? (
        <div className="card mhome-empty-state">Memuat koleksi buku...</div>
      ) : filteredBooks.length === 0 ? (
        <div className="card mhome-empty-state">
          <p>
            {books.length === 0
              ? "Rak virtualmu masih kosong. Tambahkan buku pertamamu!"
              : "Tidak ada buku yang sesuai pencarian atau filter."}
          </p>
          {books.length === 0 && (
            <button
              type="button"
              className="btn-primary"
              onClick={onOpenAddModal}>
              + Tambah Buku
            </button>
          )}
        </div>
      ) : (
        <section className="mhome-book-grid" aria-label="Daftar buku">
          {filteredBooks.map((book) => {
            const statusInfo = getStatusBadge(book.status);
            const percent = calculateBookProgress(
              book.current_page,
              book.total_pages,
            );
            const isReading = normalizeStatus(book.status) === "reading";

            return (
              <article
                key={book.id}
                className="card mhome-book-card"
                onClick={() => onSelectBook?.(book)}>
                <div className="mhome-book-cover">
                  <BookCover
                    book={book}
                    title={book.title}
                    author={book.author}
                    category={book.category}
                    coverImage={book.cover_image}
                    cover_image={book.cover_image}
                    size="md"
                  />
                </div>

                <div className="mhome-book-info">
                  <h3 className="mhome-book-title" title={book.title}>
                    {book.title}
                  </h3>
                  <p className="mhome-book-author" title={book.author}>
                    {book.author || "Penulis tidak diketahui"}
                  </p>
                  <div className="progress-track mhome-book-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <div className="mhome-book-footer">
                    <span className={statusInfo.className}>
                      {statusInfo.label}
                    </span>
                    <button
                      type="button"
                      className="mhome-book-action"
                      onClick={(event) => {
                        event.stopPropagation();
                        if (isReading) {
                          onUpdateProgress?.(book);
                        } else {
                          onSelectBook?.(book);
                        }
                      }}>
                      {isReading ? "Update" : "Detail"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
