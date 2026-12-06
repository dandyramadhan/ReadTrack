import React, { useMemo } from "react";
import PageHeader from "../components/PageHeader";
import BookCover from "../components/BookCover";
import { ICONS } from "../utils/icons";
import {
  normalizeStatus,
  getStatusBadge,
  calculateReaderMetrics,
  calculateBookProgress,
  resolveCoverUrl,
} from "../utils/bookHelpers";
import "./DashboardPage.css";

export default function DashboardPage({
  user,
  books = [],
  stats = null,
  metrics: externalMetrics,
  loading = false,
  onNavigate,
  onOpenAddModal,
  onSelectBook,
  onOpenLevelModal,
}) {
  const metrics = useMemo(
    () => externalMetrics || calculateReaderMetrics(books, stats),
    [externalMetrics, books, stats],
  );

  // Statistik dari endpoint GET /dashboard/{user_id} dengan fallback lokal
  const totalBooks = stats?.total_books ?? books.length;
  const notStartedCount =
    stats?.belum_dibaca ??
    books.filter((b) => normalizeStatus(b.status) === "not_started").length;
  const readingCount =
    stats?.sedang_dibaca ??
    books.filter((b) => normalizeStatus(b.status) === "reading").length;
  const finishedCount =
    stats?.selesai_dibaca ??
    books.filter((b) => normalizeStatus(b.status) === "finished").length;

  const annualPercent =
    stats?.completion_percentage !== undefined
      ? Math.round(Number(stats.completion_percentage))
      : totalBooks > 0
        ? Math.round((finishedCount / totalBooks) * 100)
        : 0;

  const remainingBooks =
    stats?.remaining_books ?? Math.max(0, totalBooks - finishedCount);

  const ringRadius = 52;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset =
    ringCircumference -
    (Math.min(100, annualPercent) / 100) * ringCircumference;

  // Terakhir Dibaca dari stats.last_read
  const readingBooks = books.filter(
    (b) => normalizeStatus(b.status) === "reading",
  );
  const lastReadBook = stats?.last_read ?? readingBooks[0] ?? books[0] ?? null;

  const lastReadPercent = lastReadBook
    ? calculateBookProgress(lastReadBook.current_page, lastReadBook.total_pages)
    : 0;

  const currentMonthName = new Date().toLocaleDateString("id-ID", {
    month: "long",
  });
  const booksThisMonth = stats?.books_this_month ?? 0;

  const fullName = user?.full_name || "Aria Sastra";

  const statCards = [
    {
      label: "Total Buku",
      value: totalBooks,
      iconClass: "dash-icon-total",
      icon: ICONS.statTotal,
    },
    {
      label: "Belum Dibaca",
      value: notStartedCount,
      iconClass: "dash-icon-unread",
      icon: ICONS.statBelum,
    },
    {
      label: "Sedang Dibaca",
      value: readingCount,
      iconClass: "dash-icon-reading",
      icon: ICONS.statSedang,
    },
    {
      label: "Selesai",
      value: finishedCount,
      iconClass: "dash-icon-finished",
      icon: ICONS.statSelesai,
    },
  ];

  return (
    <div className="dash-page">
      <PageHeader
        title={`Selamat Datang, ${fullName}!`}
        subtitle="Berikut adalah ringkasan progres membacamu hari ini."
        level={metrics.userLevel}
        rankTitle={metrics.rankTitle}
        formattedPages={metrics.formattedPages}
        onLevelClick={onOpenLevelModal}
        secondaryAction={{
          label: "Quick guide",
          onClick: () => onNavigate && onNavigate("guide"),
        }}
        primaryAction={{
          icon: "+",
          label: "Tambah Buku",
          onClick: onOpenAddModal,
        }}
      />

      {/* 4 Kartu Ringkasan Status */}
      <section className="dash-stats-grid" aria-label="Ringkasan Status Buku">
        {statCards.map((item) => (
          <article key={item.label} className="card dash-stat-card">
            <div className="dash-stat-top">
              <span className="dash-stat-label">{item.label}</span>
              <span
                className={`dash-stat-icon ${item.iconClass}`}
                aria-hidden="true">
                <img src={item.icon} alt="" className="rt-icon rt-icon-lg" />
              </span>
            </div>
            <div className="dash-stat-value">{loading ? "—" : item.value}</div>
          </article>
        ))}
      </section>

      {/* 3 Kartu Analitik & Aktivitas Membaca */}
      <section className="dash-bottom-grid">
        {/* Progres Membaca Tahunan */}
        <article className="card dash-annual-card">
          <h2 className="card-title dash-panel-heading">
            Progres Membaca Tahunan
          </h2>

          <div className="dash-donut-wrapper">
            <svg className="dash-donut-svg" viewBox="0 0 128 128">
              <circle
                className="dash-donut-track"
                cx="64"
                cy="64"
                r={ringRadius}
              />
              <circle
                className="dash-donut-progress"
                cx="64"
                cy="64"
                r={ringRadius}
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringDashOffset}
              />
            </svg>
            <div className="dash-donut-center">
              <span className="dash-donut-percent">{annualPercent}%</span>
              <span className="dash-donut-ratio">
                {finishedCount} / {totalBooks} Buku
              </span>
            </div>
          </div>

          <p className="dash-panel-caption">
            {totalBooks === 0
              ? "Tambahkan buku ke koleksimu untuk mulai memantau target tahunan."
              : remainingBooks === 0
                ? "Selamat! Seluruh buku dalam targetmu tahun ini telah selesai dibaca!"
                : `Selesai membidik target tahun ini! ${remainingBooks} buku lagi untuk melengkapi targetmu.`}
          </p>
        </article>

        {/* Terakhir Dibaca */}
        <article className="card dash-lastread-card">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <h2 className="card-title">Terakhir Dibaca</h2>
            {lastReadBook && (
              <button
                type="button"
                className="dash-continue-link"
                onClick={() =>
                  onSelectBook
                    ? onSelectBook(lastReadBook)
                    : onNavigate?.("reading")
                }>
                Lanjutkan <span aria-hidden="true">&rarr;</span>
              </button>
            )}
          </div>

          {lastReadBook ? (
            <div className="stack" style={{ marginTop: 18 }}>
              <div className="row" style={{ gap: 16 }}>
                <div className="dash-lastread-cover">
                  <BookCover
                    book={lastReadBook}
                    title={lastReadBook.title}
                    author={lastReadBook.author}
                    category={lastReadBook.category}
                    coverImage={lastReadBook.cover_image}
                    cover_image={lastReadBook.cover_image}
                    size="sm"
                  />
                </div>
                <div className="dash-lastread-meta">
                  <h3 className="dash-lastread-title">{lastReadBook.title}</h3>
                  <p className="dash-lastread-author">
                    {lastReadBook.author || "Penulis tidak diketahui"}
                  </p>
                  <span className="dash-lastread-status">
                    {getStatusBadge(lastReadBook.status).label}
                  </span>
                </div>
              </div>

              <div className="stack" style={{ gap: 6 }}>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${lastReadPercent}%` }}
                  />
                </div>
                <div className="dash-progress-caption">
                  <span>
                    {lastReadBook.current_page || 0} /{" "}
                    {lastReadBook.total_pages || 0} halaman
                  </span>
                  <span>{lastReadPercent}%</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="dash-empty-box">
              <p>Belum ada buku yang sedang dibaca saat ini.</p>
              <button
                type="button"
                className="btn-outline"
                onClick={onOpenAddModal}>
                + Mulai Tambah Buku
              </button>
            </div>
          )}
        </article>

        {/* Buku Bulan Ini */}
        <article className="card dash-monthly-card">
          <h2 className="card-title dash-panel-heading">Buku Bulan Ini</h2>

          <div className="dash-monthly-badge">
            <span className="dash-monthly-count">{booksThisMonth}</span>
          </div>

          <p className="dash-panel-caption">
            {booksThisMonth > 0
              ? `${booksThisMonth} buku berhasil dituntaskan pada bulan ${currentMonthName}. Target tercapai!`
              : `Belum ada buku yang dituntaskan pada bulan ${currentMonthName}. Ayo mulai membaca!`}
          </p>
        </article>
      </section>
    </div>
  );
}
