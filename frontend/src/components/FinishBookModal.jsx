import React, { useState, useEffect } from "react";
import { updateBookProgress } from "../api";
import "./BookModal.css";

export default function FinishBookModal({
  book,
  notes = "",
  onClose,
  onSuccess,
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
  }, [book]);

  useEffect(() => {
    if (!book) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [book, submitting, onClose]);

  if (!book) return null;

  const handleConfirmFinish = async () => {
    setError("");
    setSubmitting(true);
    try {
      const finalNote =
        notes?.trim() || "Menyelesaikan buku hingga halaman terakhir";
      await updateBookProgress(book.id, Number(book.total_pages), finalNote);

      if (onSuccess) {
        await onSuccess();
      }
      onClose();
    } catch (err) {
      setError(err?.message || "Gagal menandai buku sebagai selesai.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="finish-book-modal-title"
      onClick={() => !submitting && onClose()}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="finish-book-modal-title" className="modal-title">
            Telah menyelesaikan buku ini?
          </h2>
        </div>

        <div className="modal-body stack" style={{ gap: 10 }}>
          <p className="bm-delete-book-title">{book.title}</p>
          <p>
            Mengubah progress menjadi 100%, mencatat tanggal selesai, dan
            memindahkan buku ke Riwayat Membaca.
          </p>

          {error && (
            <div className="bm-alert-error" role="alert">
              {error}
            </div>
          )}
        </div>

        <div className="bm-actions" style={{ marginTop: 22 }}>
          <button
            type="button"
            className="btn-outline"
            onClick={onClose}
            disabled={submitting}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={handleConfirmFinish}
            disabled={submitting}>
            {submitting ? "Memproses..." : "Tandai Selesai"}
          </button>
        </div>
      </div>
    </div>
  );
}
