import React, { useState, useEffect } from "react";
import * as api from "../api";
import "./BookModal.css";

export default function DeleteBookModal({ book, onClose, onSuccess }) {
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

  const handleConfirmDelete = async () => {
    setError("");
    setSubmitting(true);
    try {
      const deleteFn =
        api.deleteBook ||
        api.removeBook ||
        api.deleteBookById ||
        api.default?.deleteBook;

      if (typeof deleteFn !== "function") {
        throw new Error("Fungsi deleteBook tidak ditemukan di api.js.");
      }

      await deleteFn(book.id);

      if (onSuccess) {
        await onSuccess(book.id);
      }
      onClose();
    } catch (err) {
      const detail =
        err?.response?.data?.detail ||
        err?.detail ||
        err?.message ||
        "Gagal menghapus buku.";
      setError(typeof detail === "string" ? detail : "Gagal menghapus buku.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-book-modal-title"
      onClick={() => !submitting && onClose()}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="delete-book-modal-title" className="modal-title">
            Hapus buku ini?
          </h2>
        </div>

        <div className="modal-body stack" style={{ gap: 10 }}>
          <p className="bm-delete-book-title">{book.title}</p>
          <p>
            Ini akan menghapus buku tersebut serta progress membacanya dari
            koleksi Anda. Tahapan ini tidak dapat dibatalkan. Apakah Anda yakin
            ingin menghapus Buku ini?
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
            className="btn-danger"
            onClick={handleConfirmDelete}
            disabled={submitting}>
            {submitting ? "Menghapus..." : "Delete book"}
          </button>
        </div>
      </div>
    </div>
  );
}
