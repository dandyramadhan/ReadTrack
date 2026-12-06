import React, { useState, useEffect } from "react";
import { createBook, updateBook } from "../api";
import { VALID_CATEGORIES, resolveCoverUrl } from "../utils/bookHelpers";
import "./BookModal.css";

export default function BookFormModal({
  isOpen,
  onClose,
  onSuccess,
  bookToEdit = null,
  user = null,
}) {
  const isEditMode = Boolean(bookToEdit);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("Self-Help");
  const [totalPages, setTotalPages] = useState("");
  const [coverFile, setCoverFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (bookToEdit) {
      setTitle(bookToEdit.title || "");
      setAuthor(bookToEdit.author || "");
      setCategory(
        VALID_CATEGORIES.includes(bookToEdit.category)
          ? bookToEdit.category
          : "General",
      );
      setTotalPages(bookToEdit.total_pages ?? "");
      setCoverFile(null);
      setPreviewUrl(resolveCoverUrl(bookToEdit.cover_image));
    } else {
      setTitle("");
      setAuthor("");
      setCategory("Self-Help");
      setTotalPages("");
      setCoverFile(null);
      setPreviewUrl("");
    }
    setError("");
  }, [isOpen, bookToEdit]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const maxBytes = 2 * 1024 * 1024; // 2 MB
    if (file.size > maxBytes) {
      setError("Ukuran gambar cover maksimal 2 MB agar aplikasi tetap ringan.");
      e.target.value = "";
      return;
    }

    setError("");
    setCoverFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleReset = () => {
    if (isEditMode && bookToEdit) {
      setTitle(bookToEdit.title || "");
      setAuthor(bookToEdit.author || "");
      setCategory(
        VALID_CATEGORIES.includes(bookToEdit.category)
          ? bookToEdit.category
          : "General",
      );
      setTotalPages(bookToEdit.total_pages ?? "");
      setCoverFile(null);
      setPreviewUrl(resolveCoverUrl(bookToEdit.cover_image));
    } else {
      setTitle("");
      setAuthor("");
      setCategory("Self-Help");
      setTotalPages("");
      setCoverFile(null);
      setPreviewUrl("");
    }
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const trimmedTitle = title.trim();
    const pagesNum = Number(totalPages);

    if (!trimmedTitle) {
      setError("Judul buku wajib diisi.");
      return;
    }
    if (!Number.isInteger(pagesNum) || pagesNum <= 0) {
      setError("Total halaman wajib diisi dengan angka bulat lebih dari 0.");
      return;
    }
    if (!isEditMode && !user?.id) {
      setError("Sesi pengguna tidak valid. Silakan login ulang.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("title", trimmedTitle);
      formData.append("author", author.trim());
      formData.append("category", category);
      formData.append("total_pages", String(pagesNum));

      if (coverFile) {
        formData.append("cover_image", coverFile);
      }

      if (isEditMode) {
        await updateBook(bookToEdit.id, formData);
      } else {
        formData.append("user_id", String(user.id));
        await createBook(formData);
      }

      if (onSuccess) {
        await onSuccess();
      }
      onClose();
    } catch (err) {
      setError(err?.message || "Gagal menyimpan data buku.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-form-modal-title"
      onClick={() => !submitting && onClose()}>
      <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="book-form-modal-title" className="modal-title">
            {isEditMode ? "Edit Buku" : "Tambah buku"}
          </h2>
          <p className="card-subtitle">
            {isEditMode
              ? "Jaga agar rak virtual Anda tetap rapi, edit buku satu-persatu"
              : "Jaga agar rak virtual Anda tetap rapi, tambah buku satu-persatu"}
          </p>
        </div>

        <div className="card">
          <div className="stack" style={{ gap: 4, marginBottom: 18 }}>
            <h3 className="card-title">Informasi Buku</h3>
            <p className="card-subtitle" style={{ marginTop: 0 }}>
              Judul buku dan total halaman wajib diisi.
            </p>
          </div>

          {error && (
            <div className="bm-alert-error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="stack" noValidate>
            <div className="bm-grid">
              <div className="form-group">
                <label htmlFor="bf-title" className="form-label">
                  Judul <span className="text-accent">*</span>
                </label>
                <input
                  id="bf-title"
                  type="text"
                  className="form-input"
                  placeholder="Contoh: Atomic Habits"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="bf-category" className="form-label">
                  Kategori
                </label>
                <select
                  id="bf-category"
                  className="form-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}>
                  {VALID_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="bf-author" className="form-label">
                  Penulis
                </label>
                <input
                  id="bf-author"
                  type="text"
                  className="form-input"
                  placeholder="Contoh: James Clear"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="bf-total-pages" className="form-label">
                  Total Halaman <span className="text-accent">*</span>
                </label>
                <input
                  id="bf-total-pages"
                  type="number"
                  min="1"
                  className="form-input"
                  placeholder="Contoh: 300"
                  value={totalPages}
                  onChange={(e) => setTotalPages(e.target.value)}
                  required
                />
              </div>

              <div className="form-group bm-full">
                <label htmlFor="bf-cover-image" className="form-label">
                  {isEditMode
                    ? "Upload Cover Baru (Opsional)"
                    : "Cover Buku (Opsional)"}
                </label>
                <div className="bm-file-wrap">
                  <input
                    id="bf-cover-image"
                    type="file"
                    accept="image/*"
                    className="bm-file-input"
                    onChange={handleFileChange}
                  />
                  {previewUrl && (
                    <img
                      src={previewUrl}
                      alt="Preview cover buku"
                      className="bm-preview-img"
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="info-banner">
              {isEditMode
                ? "Saat Anda edit buku ini, Progress membaca tetap terjaga."
                : "Buku baru akan berstatus 'Belum dibaca'. Mulai membaca dari Detail Buku."}
            </div>

            <div className="bm-actions">
              <button
                type="button"
                className="btn-outline"
                onClick={onClose}
                disabled={submitting}>
                Cancel
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={handleReset}
                disabled={submitting}>
                Reset
              </button>
              <button
                type="submit"
                className="btn-primary"
                disabled={submitting}>
                {submitting
                  ? "Menyimpan..."
                  : isEditMode
                    ? "Simpan Perubahan"
                    : "Simpan Buku"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
