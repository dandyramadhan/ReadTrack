import React, { useState, useEffect, useCallback, useMemo } from "react";
import { updateBookProgress, getBookHistory } from "../api";
import PageHeader from "../components/PageHeader";
import BookCover from "../components/BookCover";
import BookFormModal from "../components/BookFormModal";
import DeleteBookModal from "../components/DeleteBookModal";
import FinishBookModal from "../components/FinishBookModal";
import {
  normalizeStatus,
  getStatusLabelID,
  calculateReaderMetrics,
  calculateBookProgress,
  formatDateID,
} from "../utils/bookHelpers";
import "./DetailBukuPage.css";

export default function DetailBukuPage({
  book,
  books = [],
  metrics: externalMetrics,
  onBack,
  onBooksChanged,
  onOpenLevelModal,
  openProgressToken = 0,
}) {
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Panel Update Progress
  const [isUpdatingProgress, setIsUpdatingProgress] = useState(false);
  const [pageInput, setPageInput] = useState(0);
  const [noteInput, setNoteInput] = useState("");
  const [submittingProgress, setSubmittingProgress] = useState(false);
  const [progressError, setProgressError] = useState("");

  // Modals Reusable
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [finishModalData, setFinishModalData] = useState(null); // { book, notes }

  const metrics = useMemo(
    () => externalMetrics || calculateReaderMetrics(books),
    [externalMetrics, books],
  );

  const loadHistory = useCallback(async () => {
    if (!book?.id) return;
    setLoadingHistory(true);
    try {
      const logs = await getBookHistory(book.id);
      setHistory(Array.isArray(logs) ? logs : []);
    } catch (err) {
      console.error("Gagal memuat riwayat progres buku:", err);
    } finally {
      setLoadingHistory(false);
    }
  }, [book?.id]);

  // Sinkronisasi input halaman saat current_page berubah tanpa memicu ulang fetch history
  useEffect(() => {
    setPageInput(Number(book?.current_page || 0));
  }, [book?.current_page]);

  // Muat riwayat hanya saat ID buku berubah & cegah race condition dengan isMounted
  useEffect(() => {
    if (!book?.id) return;
    let isMounted = true;

    setNoteInput("");
    setProgressError("");
    setIsUpdatingProgress(false);
    setLoadingHistory(true);

    getBookHistory(book.id)
      .then((logs) => {
        if (isMounted) {
          setHistory(Array.isArray(logs) ? logs : []);
        }
      })
      .catch((err) => {
        if (isMounted) {
          console.error("Gagal memuat riwayat progres buku:", err);
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoadingHistory(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [book?.id]);

  // Aksi cepat "Update Progres" dari Beranda mobile: buka panel progres
  // ketika token bertambah. Token 0 berarti navigasi biasa (panel tetap tertutup).
  useEffect(() => {
    if (openProgressToken > 0 && book?.id) {
      setIsUpdatingProgress(true);
      setProgressError("");
    }
  }, [openProgressToken, book?.id]);

  if (!book) {
    return (
      <div className="card stack">
        <p className="text-secondary">Buku tidak ditemukan.</p>
        <div>
          <button type="button" className="btn-outline" onClick={onBack}>
            &larr; Kembali ke Koleksi Buku
          </button>
        </div>
      </div>
    );
  }

  const statusNorm = normalizeStatus(book.status);
  const statusLabel = getStatusLabelID(book.status);
  const totalPages = Number(book.total_pages || 0);
  const currentPage = Number(book.current_page || 0);
  const percent = calculateBookProgress(currentPage, totalPages);

  const statusBadgeClass =
    statusNorm === "finished"
      ? "badge-selesai"
      : statusNorm === "reading"
        ? "badge-sedang"
        : "badge-belum";

  const handleStartReading = async () => {
    setProgressError("");
    setSubmittingProgress(true);
    try {
      const initialPage = Math.min(1, totalPages);
      await updateBookProgress(book.id, initialPage, "Mulai membaca buku");
      if (onBooksChanged) {
        await onBooksChanged();
      }
      await loadHistory();
    } catch (err) {
      setProgressError(err?.message || "Gagal memulai sesi membaca.");
    } finally {
      setSubmittingProgress(false);
    }
  };

  const adjustPagePreview = (delta) => {
    const next = Math.min(
      totalPages,
      Math.max(0, Number(pageInput || 0) + delta),
    );
    setPageInput(next);
  };

  const handleSaveProgressSubmit = async (e) => {
    e.preventDefault();
    setProgressError("");

    const targetPage = Number(pageInput);
    if (
      !Number.isInteger(targetPage) ||
      targetPage < 0 ||
      targetPage > totalPages
    ) {
      setProgressError(
        `Jumlah halaman harus berada di antara 0 dan ${totalPages}.`,
      );
      return;
    }

    if (
      targetPage === totalPages &&
      totalPages > 0 &&
      statusNorm !== "finished"
    ) {
      setFinishModalData({ book, notes: noteInput });
      return;
    }

    setSubmittingProgress(true);
    try {
      await updateBookProgress(book.id, targetPage, noteInput.trim());
      if (onBooksChanged) {
        await onBooksChanged();
      }
      await loadHistory();
      setIsUpdatingProgress(false);
      setNoteInput("");
    } catch (err) {
      setProgressError(err?.message || "Gagal menyimpan progres membaca.");
    } finally {
      setSubmittingProgress(false);
    }
  };

  const formatLogTimestamp = (isoString) => {
    if (!isoString) return "—";
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return isoString;
    return d.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="db-page">
      <PageHeader
        title="Detail Buku"
        subtitle="Buku anda, Progress Membaca, dan Waktu Baca dalam satu tempat"
        level={metrics.userLevel}
        rankTitle={metrics.rankTitle}
        formattedPages={metrics.formattedPages}
        onLevelClick={onOpenLevelModal}
        backLabel="Kembali ke Koleksi Buku"
        onBack={onBack}
      />

      {/* Kartu 1: Informasi Utama Buku */}
      <section className="card db-overview-card">
        <div className="db-cover-wrap">
          <BookCover
            book={book}
            title={book.title}
            author={book.author}
            category={book.category}
            coverImage={book.cover_image}
            cover_image={book.cover_image}
            size="lg"
          />
        </div>

        <div className="db-info-col">
          <h2 className="db-book-title">{book.title}</h2>
          <p className="db-book-author">
            {book.author || "Penulis tidak diketahui"}
          </p>
          <span className="db-book-category">{book.category || "General"}</span>

          <div style={{ marginTop: 10 }}>
            <span className={statusBadgeClass}>{statusLabel}</span>
          </div>

          <div className="db-action-row">
            {statusNorm === "not_started" ? (
              <button
                type="button"
                className="btn-primary"
                onClick={handleStartReading}
                disabled={submittingProgress}>
                {submittingProgress ? "Memulai..." : "Mulai Membaca"}
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setPageInput(currentPage);
                  setProgressError("");
                  setIsUpdatingProgress((prev) => !prev);
                }}>
                Update progress
              </button>
            )}

            <button
              type="button"
              className="btn-outline"
              onClick={() => setIsEditOpen(true)}>
              Edit buku
            </button>

            <button
              type="button"
              className="btn-outline db-delete-outline"
              onClick={() => setIsDeleteOpen(true)}>
              Hapus
            </button>
          </div>
        </div>
      </section>

      {/* Panel Update Progress (Muncul saat klik "Update progress") */}
      {isUpdatingProgress && (
        <section className="card db-update-panel">
          <div className="stack" style={{ gap: 4 }}>
            <h3 className="card-title">Update Progress Membaca Buku</h3>
            <p className="card-subtitle" style={{ marginTop: 0 }}>
              Sedikit demi sedikit lama-lama menjadi bukit.
            </p>
          </div>

          {progressError && (
            <div
              className="bm-alert-error"
              role="alert"
              style={{ marginTop: 12 }}>
              {progressError}
            </div>
          )}

          <form
            onSubmit={handleSaveProgressSubmit}
            className="stack"
            style={{ marginTop: 16 }}>
            <div className="db-stepper-row">
              <div className="form-group">
                <label htmlFor="db-page-input" className="form-label">
                  Halaman terakhir dibaca (Total halaman: {totalPages})
                </label>
                <div className="row" style={{ flexWrap: "wrap", gap: 10 }}>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => adjustPagePreview(-10)}>
                    - 10 halaman
                  </button>

                  <input
                    id="db-page-input"
                    type="number"
                    min="0"
                    max={totalPages}
                    className="form-input db-stepper-input"
                    value={pageInput}
                    onChange={(e) => setPageInput(e.target.value)}
                  />

                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => adjustPagePreview(10)}>
                    + 10 halaman
                  </button>

                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => setPageInput(totalPages)}>
                    Ke halaman terakhir
                  </button>
                </div>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="db-note-input" className="form-label">
                Catatan Sesi Baca (Opsional)
              </label>
              <input
                id="db-note-input"
                type="text"
                className="form-input"
                placeholder="Tulis ringkasan singkat atau bab yang baru saja dibaca..."
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
              />
            </div>

            <div className="info-banner">
              Simpan halaman terakhir atau tandai &apos;Selesai dibaca&apos;.
              Status &apos;Selesai dibaca&apos; mencatat tanggal penyelesaian
              dan menambahkan buku tersebut ke riwayat membaca.
            </div>

            <div className="row db-progress-actions" style={{ gap: 10 }}>
              <button
                type="button"
                className="btn-outline"
                onClick={() => setIsUpdatingProgress(false)}
                disabled={submittingProgress}>
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary"
                disabled={submittingProgress}>
                {submittingProgress ? "Menyimpan..." : "Simpan progress"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Kartu 2: Progress Membaca */}
      <section className="card stack">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <h3 className="card-title">Progress Membaca</h3>
          <span className="badge-soft">{percent}% Selesai</span>
        </div>

        <div className="db-pages-hero">
          <span className="db-pages-num">{currentPage}</span>
          <span className="text-secondary">halaman dari</span>
          <span className="db-pages-num">{totalPages}</span>
        </div>

        <div className="db-metrics-grid" aria-label="Ringkasan progres buku">
          <div className="db-metric">
            <strong>{currentPage}</strong>
            <span>Halaman Dibaca</span>
          </div>
          <div className="db-metric">
            <strong>{totalPages}</strong>
            <span>Total Halaman</span>
          </div>
          <div className="db-metric">
            <strong>{percent}%</strong>
            <span>Persentase Progres</span>
          </div>
        </div>

        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${percent}%` }} />
        </div>

        <div className="db-dates-grid">
          <div>
            <div className="db-date-label">Waktu mulai</div>
            <div className="db-date-value">{formatDateID(book.start_date)}</div>
          </div>

          <div>
            <div className="db-date-label">Waktu Selesai</div>
            <div className="db-date-value">
              {formatDateID(book.finish_date)}
            </div>
          </div>
        </div>

        {statusNorm !== "finished" && (
          <div>
            <button
              type="button"
              className="btn-outline"
              onClick={() => setFinishModalData({ book, notes: noteInput })}>
              Tandai Selesai
            </button>
          </div>
        )}
      </section>

      {/* Kartu 3: Riwayat Catatan Bacaan (GET /books/{book_id}/history) */}
      <section className="card stack">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <h3 className="card-title">Riwayat Catatan Bacaan</h3>
            <p className="card-subtitle">
              Catatan progres setiap kali kamu memperbarui halaman baca.
            </p>
          </div>
        </div>

        {loadingHistory ? (
          <p className="text-secondary" style={{ fontSize: 13.5 }}>
            Memuat riwayat catatan...
          </p>
        ) : history.length === 0 ? (
          <p className="text-secondary" style={{ fontSize: 13.5 }}>
            Belum ada catatan progres bacaan untuk buku ini.
          </p>
        ) : (
          <ul className="db-history-list">
            {history.map((item) => {
              const delta = Number(item.pages_read || 0);
              const deltaLabel =
                delta > 0
                  ? `+${delta} halaman`
                  : delta < 0
                    ? `${delta} halaman`
                    : "Pembaruan status";

              return (
                <li key={item.id} className="db-history-item">
                  <div className="db-history-top">
                    <span className="badge-soft">{deltaLabel}</span>
                    <span className="text-secondary" style={{ fontSize: 12 }}>
                      {formatLogTimestamp(item.logged_at)}
                    </span>
                  </div>
                  {item.notes && (
                    <p className="db-history-note">{item.notes}</p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Modals Reusable */}
      <BookFormModal
        isOpen={isEditOpen}
        bookToEdit={book}
        onClose={() => setIsEditOpen(false)}
        onSuccess={async () => {
          if (onBooksChanged) await onBooksChanged();
        }}
      />

      <DeleteBookModal
        book={isDeleteOpen ? book : null}
        onClose={() => setIsDeleteOpen(false)}
        onSuccess={async () => {
          if (onBooksChanged) await onBooksChanged();
          if (onBack) onBack();
        }}
      />

      <FinishBookModal
        book={finishModalData?.book}
        notes={finishModalData?.notes}
        onClose={() => setFinishModalData(null)}
        onSuccess={async () => {
          setIsUpdatingProgress(false);
          if (onBooksChanged) await onBooksChanged();
          await loadHistory();
        }}
      />
    </div>
  );
}
