import React, { useState, useEffect, useMemo } from "react";
import PageHeader from "../components/PageHeader";
import BookCover from "../components/BookCover";
import BookFormModal from "../components/BookFormModal";
import DeleteBookModal from "../components/DeleteBookModal";
import { ICONS } from "../utils/icons";
import {
  VALID_CATEGORIES,
  normalizeStatus,
  getStatusBadge,
  getCategoryBadgeClass,
  calculateReaderMetrics,
  // resolveCoverUrl,
} from "../utils/bookHelpers";
import "./KoleksiPage.css";

const ITEMS_PER_PAGE = 6;

export default function KoleksiPage({
  books = [],
  metrics: externalMetrics,
  loading = false,
  onBooksChanged,
  onOpenAddModal,
  onSelectBook,
  onOpenLevelModal,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const [editingBook, setEditingBook] = useState(null);
  const [deletingBook, setDeletingBook] = useState(null);

  const metrics = useMemo(
    () => externalMetrics || calculateReaderMetrics(books),
    [externalMetrics, books],
  );

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return books.filter((book) => {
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

      const matchesStatus =
        selectedStatus === "all" ||
        normalizeStatus(book.status) === selectedStatus;

      return matchesQuery && matchesCategory && matchesStatus;
    });
  }, [books, searchQuery, selectedCategory, selectedStatus]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, selectedStatus]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredBooks.length / ITEMS_PER_PAGE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedBooks = filteredBooks.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE,
  );

  return (
    <div className="kol-page">
      <PageHeader
        title="Koleksi Buku"
        subtitle="Kelola seluruh buku dalam rak virtual milikmu."
        level={metrics.userLevel}
        rankTitle={metrics.rankTitle}
        formattedPages={metrics.formattedPages}
        onLevelClick={onOpenLevelModal}
        primaryAction={{
          icon: "+",
          label: "Tambah Buku",
          onClick: onOpenAddModal,
        }}
      />

      {/* Toolbar Pencarian & Filter */}
      <section className="kol-toolbar" aria-label="Pencarian dan Filter Buku">
        <div className="kol-search-box">
          <img
            src={ICONS.search}
            alt=""
            className="rt-icon rt-icon-sm kol-search-icon"
            aria-hidden="true"
          />
          <input
            type="text"
            className="form-input kol-search-input"
            placeholder="Cari judul atau penulis..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="kol-search-clear"
              onClick={() => setSearchQuery("")}
              aria-label="Hapus pencarian">
              &times;
            </button>
          )}
        </div>

        <select
          className="form-select kol-filter-select"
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

        <select
          className="form-select kol-filter-select"
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          aria-label="Filter Status">
          <option value="all">Status</option>
          <option value="not_started">Belum Dibaca (Not started)</option>
          <option value="reading">Sedang Dibaca (Reading)</option>
          <option value="finished">Selesai (Finished)</option>
        </select>
      </section>

      {/* Grid Kartu Buku */}
      {loading ? (
        <div className="card kol-empty-state">Memuat koleksi buku...</div>
      ) : paginatedBooks.length === 0 ? (
        <div className="card kol-empty-state">
          <p className="text-secondary">
            {books.length === 0
              ? "Rak virtual kamu masih kosong. Tambahkan buku pertamamu!"
              : "Tidak ada buku yang sesuai dengan pencarian atau filter."}
          </p>
          {books.length === 0 && (
            <button
              type="button"
              className="btn-primary"
              onClick={onOpenAddModal}>
              <span>+</span> Tambah Buku
            </button>
          )}
        </div>
      ) : (
        <section className="kol-grid" aria-label="Daftar Koleksi Buku">
          {paginatedBooks.map((book) => {
            const statusInfo = getStatusBadge(book.status);

            return (
              <article
                key={book.id}
                className="card kol-book-card"
                onClick={() => onSelectBook && onSelectBook(book)}>
                <div className="kol-card-body">
                  <div className="kol-cover-slot">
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

                  <div className="kol-book-info">
                    <span className={getCategoryBadgeClass(book.category)}>
                      {book.category || "General"}
                    </span>
                    <h2 className="kol-book-title" title={book.title}>
                      {book.title}
                    </h2>
                    <p className="kol-book-author" title={book.author}>
                      {book.author || "Penulis tidak diketahui"}
                    </p>
                  </div>
                </div>

                <div className="kol-card-footer">
                  <span className={statusInfo.className}>
                    {statusInfo.label}
                  </span>

                  <div className="row" style={{ gap: 6 }}>
                    <button
                      type="button"
                      className="btn-icon"
                      title="Edit Buku"
                      aria-label={`Edit ${book.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingBook(book);
                      }}>
                      <img
                        src={ICONS.edit}
                        alt=""
                        className="rt-icon rt-icon-sm"
                        aria-hidden="true"
                      />
                    </button>

                    <button
                      type="button"
                      className="btn-icon danger"
                      title="Hapus Buku"
                      aria-label={`Hapus ${book.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeletingBook(book);
                      }}>
                      <img
                        src={ICONS.delete}
                        alt=""
                        className="rt-icon rt-icon-sm"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Paginasi */}
      {filteredBooks.length > 0 && (
        <footer className="kol-pagination-bar">
          <span className="text-secondary" style={{ fontSize: 13 }}>
            Menampilkan koleksi buku ({filteredBooks.length} buku)
          </span>

          <div className="row" style={{ gap: 6 }}>
            <button
              type="button"
              className="kol-page-btn"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              aria-label="Halaman sebelumnya">
              &lsaquo;
            </button>

            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
              (pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  className={`kol-page-btn ${
                    safePage === pageNum ? "active" : ""
                  }`}
                  onClick={() => setCurrentPage(pageNum)}>
                  {pageNum}
                </button>
              ),
            )}

            <button
              type="button"
              className="kol-page-btn"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Halaman berikutnya">
              &rsaquo;
            </button>
          </div>
        </footer>
      )}

      <BookFormModal
        isOpen={Boolean(editingBook)}
        bookToEdit={editingBook}
        onClose={() => setEditingBook(null)}
        onSuccess={onBooksChanged}
      />

      <DeleteBookModal
        book={deletingBook}
        onClose={() => setDeletingBook(null)}
        onSuccess={onBooksChanged}
      />
    </div>
  );
}
