import React, { useState, useMemo } from "react";
import { updateBookProgress } from "../api";
import PageHeader from "../components/PageHeader";
import BookCover from "../components/BookCover";
import FinishBookModal from "../components/FinishBookModal";
import {
  normalizeStatus,
  getStatusBadge,
  calculateReaderMetrics,
  calculateBookProgress,
  formatDateID,
} from "../utils/bookHelpers";
import "./SedangDibacaPage.css";

export default function SedangDibacaPage({
  books = [],
  metrics: externalMetrics,
  loading = false,
  onBooksChanged,
  onNavigate,
  onSelectBook,
  onOpenLevelModal,
}) {
  const [expandedBookId, setExpandedBookId] = useState(null);
  const [pageInput, setPageInput] = useState("");
  const [noteInput, setNoteInput] = useState("");
  const [submittingId, setSubmittingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [finishingState, setFinishingState] = useState(null); // { book, notes }

  const metrics = useMemo(
    () => externalMetrics || calculateReaderMetrics(books),
    [externalMetrics, books],
  );

  const activeBooks = useMemo(
    () => books.filter((b) => normalizeStatus(b.status) === "reading"),
    [books],
  );

  const openInlineEditor = (book) => {
    setExpandedBookId(book.id);
    setPageInput(String(book.current_page ?? 0));
    setNoteInput("");
    setErrorMsg("");
  };

  const closeInlineEditor = () => {
    setExpandedBookId(null);
    setPageInput("");
    setNoteInput("");
    setErrorMsg("");
  };

  const handleSaveProgress = async (e, book) => {
    e.preventDefault();
    setErrorMsg("");

    const targetPage = Number(pageInput);
    const maxPages = Number(book.total_pages || 0);

    if (
      pageInput === "" ||
      !Number.isInteger(targetPage) ||
      targetPage < 0 ||
      targetPage > maxPages
    ) {
      setErrorMsg(`Halaman harus berupa angka bulat antara 0 dan ${maxPages}.`);
      return;
    }

    // Jika mencapai halaman terakhir, tampilkan pop-up konfirmasi selesai baca
    if (targetPage === maxPages && maxPages > 0) {
      setFinishingState({ book, notes: noteInput });
      return;
    }

    setSubmittingId(book.id);
    try {
      await updateBookProgress(book.id, targetPage, noteInput.trim());
      if (onBooksChanged) {
        await onBooksChanged();
      }
      closeInlineEditor();
    } catch (err) {
      setErrorMsg(err?.message || "Gagal memperbarui progres membaca.");
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="sd-page">
      <PageHeader
        title="Sedang Dibaca"
        subtitle="Pantau progres membacamu secara berkala di sini."
        level={metrics.userLevel}
        rankTitle={metrics.rankTitle}
        formattedPages={metrics.formattedPages}
        onLevelClick={onOpenLevelModal}
      />

      {loading ? (
        <div className="card sd-empty-state">Memuat daftar bacaan aktif...</div>
      ) : activeBooks.length === 0 ? (
        <div className="card sd-empty-state">
          <p className="text-secondary">
            Belum ada buku yang sedang dibaca saat ini. Pilih buku dari koleksi
            untuk mulai membaca!
          </p>
          {onNavigate && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => onNavigate("collection")}>
              Jelajahi Koleksi Buku
            </button>
          )}
        </div>
      ) : (
        <section className="stack" aria-label="Daftar Buku Sedang Dibaca">
          {activeBooks.map((book) => {
            const isExpanded = expandedBookId === book.id;
            const percent = calculateBookProgress(
              book.current_page,
              book.total_pages,
            );
            const statusInfo = getStatusBadge(book.status);

            return (
              <article
                key={book.id}
                className={`card sd-book-card ${isExpanded ? "expanded" : ""}`}>
                {/* Baris Info Utama Buku */}
                <div className="sd-card-top">
                  <div
                    className="sd-book-main"
                    onClick={() => onSelectBook && onSelectBook(book)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && onSelectBook) {
                        onSelectBook(book);
                      }
                    }}>
                    <div className="sd-cover-slot">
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

                    <div className="sd-book-meta">
                      <h2 className="sd-book-title">{book.title}</h2>
                      <p className="sd-book-author">
                        {book.author || "Penulis tidak diketahui"}
                      </p>
                      <div className="sd-book-submeta">
                        <span>Mulai: {formatDateID(book.start_date)}</span>
                        <span className="sd-dot">&bull;</span>
                        <strong>
                          {book.current_page || 0} / {book.total_pages || 0} hal
                        </strong>
                        <span className="sd-dot">&bull;</span>
                        <span>{percent}%</span>
                      </div>
                    </div>
                  </div>

                  <span className={statusInfo.className}>
                    {statusInfo.label}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${percent}%` }}
                  />
                </div>

                {/* Area Update Progres (Inline atau Tombol Buka) */}
                {isExpanded ? (
                  <form
                    className="sd-inline-form"
                    onSubmit={(e) => handleSaveProgress(e, book)}
                    noValidate>
                    {errorMsg && (
                      <div className="sd-inline-error" role="alert">
                        {errorMsg}
                      </div>
                    )}

                    <div className="sd-inline-controls">
                      <div className="sd-page-field-group">
                        <label
                          htmlFor={`sd-page-${book.id}`}
                          className="sd-inline-label">
                          Update Halaman Terakhir:
                        </label>
                        <div className="row" style={{ gap: 8 }}>
                          <input
                            id={`sd-page-${book.id}`}
                            type="number"
                            min="0"
                            max={book.total_pages}
                            className="form-input sd-page-input"
                            value={pageInput}
                            onChange={(e) => setPageInput(e.target.value)}
                            required
                          />
                          <span
                            className="text-secondary"
                            style={{ fontSize: 13 }}>
                            / {book.total_pages}
                          </span>
                        </div>
                      </div>

                      <div className="sd-note-field-group">
                        <input
                          type="text"
                          className="form-input sd-note-input"
                          placeholder="Catatan singkat bacaan (opsional)..."
                          value={noteInput}
                          onChange={(e) => setNoteInput(e.target.value)}
                        />
                      </div>

                      <div className="row" style={{ gap: 8 }}>
                        <button
                          type="button"
                          className="btn-outline"
                          onClick={closeInlineEditor}
                          disabled={submittingId === book.id}>
                          Batal
                        </button>
                        <button
                          type="submit"
                          className="btn-primary"
                          disabled={submittingId === book.id}>
                          {submittingId === book.id
                            ? "Menyimpan..."
                            : "Simpan Progres"}
                        </button>
                      </div>
                    </div>
                  </form>
                ) : (
                  <div className="sd-card-footer">
                    <button
                      type="button"
                      className="btn-outline"
                      onClick={() => openInlineEditor(book)}>
                      Update Progres
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* Pop-up Ucapan & Konfirmasi Selesai Baca */}
      <FinishBookModal
        book={finishingState?.book}
        notes={finishingState?.notes}
        onClose={() => setFinishingState(null)}
        onSuccess={async () => {
          closeInlineEditor();
          if (onBooksChanged) {
            await onBooksChanged();
          }
        }}
      />
    </div>
  );
}
