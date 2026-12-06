import React, { useState, useMemo } from "react";
import PageHeader from "../components/PageHeader";
import BookCover from "../components/BookCover";
import { ICONS } from "../utils/icons";
import {
  VALID_CATEGORIES,
  normalizeStatus,
  getCategoryBadgeClass,
  calculateReaderMetrics,
  formatDateID,
} from "../utils/bookHelpers";
import "./RiwayatPage.css";

export default function RiwayatPage({
  books = [],
  metrics: externalMetrics,
  loading = false,
  onSelectBook,
  onOpenLevelModal,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  const metrics = useMemo(
    () => externalMetrics || calculateReaderMetrics(books),
    [externalMetrics, books],
  );

  const finishedBooks = useMemo(
    () => books.filter((b) => normalizeStatus(b.status) === "finished"),
    [books],
  );

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return finishedBooks.filter((book) => {
      const matchesQuery =
        !q ||
        String(book.title || "")
          .toLowerCase()
          .includes(q) ||
        String(book.author || "")
          .toLowerCase()
          .includes(q);

      const matchesCategory =
        selectedCategory === "all" || book.category === selectedCategory;

      return matchesQuery && matchesCategory;
    });
  }, [finishedBooks, searchQuery, selectedCategory]);

  return (
    <div className="rw-page">
      <PageHeader
        title="Riwayat Membaca"
        subtitle="Evaluasi pencapaian membaca buku yang telah selesai."
        level={metrics.userLevel}
        rankTitle={metrics.rankTitle}
        formattedPages={metrics.formattedPages}
        onLevelClick={onOpenLevelModal}
      />

      {/* Toolbar Pencarian & Filter */}
      <section className="rw-toolbar" aria-label="Filter Riwayat Membaca">
        <div className="rw-toolbar-left">
          <div className="rw-search-box">
            <img
              src={ICONS.search}
              alt=""
              className="rt-icon rt-icon-sm rw-search-icon"
              aria-hidden="true"
            />
            <input
              type="text"
              className="form-input rw-search-input"
              placeholder="Cari buku yang selesai..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="form-select rw-filter-select"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter Kategori">
            <option value="all">Semua Kategori</option>
            {VALID_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <span
          className="text-secondary"
          style={{ fontSize: 13.5, fontWeight: 500 }}>
          Finished books ({filteredBooks.length})
        </span>
      </section>

      {/* Tabel Riwayat Buku Selesai */}
      {loading ? (
        <div className="card rw-empty-state">Memuat riwayat membaca...</div>
      ) : filteredBooks.length === 0 ? (
        <div className="card rw-empty-state">
          <p className="text-secondary">
            {finishedBooks.length === 0
              ? "Belum ada buku yang selesai dibaca. Terus lanjutkan bacaanmu!"
              : "Tidak ada buku selesai yang cocok dengan pencarian atau kategori tersebut."}
          </p>
        </div>
      ) : (
        <div className="card rw-table-card">
          <div className="rw-table-responsive">
            <table className="rw-table">
              <thead>
                <tr>
                  <th>Cover</th>
                  <th>Judul</th>
                  <th>Penulis</th>
                  <th>Kategori</th>
                  <th>Mulai</th>
                  <th>Selesai</th>
                  <th>Halaman</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredBooks.map((book) => (
                  <tr key={book.id}>
                    <td>
                      <div className="rw-cover-cell">
                        <BookCover
                          book={book}
                          title={book.title}
                          author={book.author}
                          category={book.category}
                          coverImage={book.cover_image}
                          cover_image={book.cover_image}
                          size="sm"
                        />
                      </div>
                    </td>
                    <td className="rw-title-cell">{book.title}</td>
                    <td className="text-secondary">
                      {book.author || "Anonim"}
                    </td>
                    <td>
                      <span className={getCategoryBadgeClass(book.category)}>
                        {book.category || "General"}
                      </span>
                    </td>
                    <td className="rw-date-cell">
                      {formatDateID(book.start_date)}
                    </td>
                    <td className="rw-date-cell">
                      {formatDateID(book.finish_date)}
                    </td>
                    <td className="rw-pages-cell">{book.total_pages}</td>
                    <td>
                      <button
                        type="button"
                        className="rw-detail-link"
                        onClick={() => onSelectBook && onSelectBook(book)}>
                        Lihat Detail
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
