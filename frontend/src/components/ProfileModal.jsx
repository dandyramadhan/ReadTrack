import React, { useEffect, useState } from "react";
import { updateUserProfile } from "../api";
import "./ProfileModal.css";

function getInitials(name) {
  const value = String(name || "").trim();
  if (!value) return "U";
  return value
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

export default function ProfileModal({ isOpen, onClose, user, onSaved }) {
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;

    setFullName(user?.full_name || "");
    setError("");
    setLoading(false);
  }, [isOpen, user?.full_name]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const initials = getInitials(fullName || user?.full_name);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const trimmedName = fullName.trim();
    if (!trimmedName) {
      setError("Display name tidak boleh kosong.");
      return;
    }

    if (!user?.id) {
      setError("Data pengguna tidak ditemukan. Silakan login ulang.");
      return;
    }

    setLoading(true);
    try {
      const updatedUser = await updateUserProfile(user.id, trimmedName);
      if (onSaved) {
        onSaved(updatedUser);
      }
      onClose?.();
    } catch (err) {
      setError(
        err?.message || "Gagal menyimpan display name. Silakan coba lagi.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget && !loading) {
          onClose?.();
        }
      }}>
      <div
        className="modal profile-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title">
        <div className="profile-modal-header">
          <div>
            <p className="profile-modal-eyebrow">Pengaturan Akun</p>
            <h2 id="profile-modal-title" className="modal-title">
              Edit Profil
            </h2>
          </div>
          <button
            type="button"
            className="profile-modal-close"
            onClick={onClose}
            aria-label="Tutup edit profil"
            disabled={loading}>
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div className="profile-avatar-block">
          <div className="profile-avatar-large" aria-hidden="true">
            {initials}
          </div>
          <div className="profile-avatar-copy">
            <p className="profile-avatar-name">{fullName.trim() || "Nama Kamu"}</p>
            <p className="profile-avatar-hint">
              Inisial avatar mengikuti display name kamu.
            </p>
          </div>
        </div>

        {error && (
          <div className="profile-alert profile-alert-error" role="alert">
            {error}
          </div>
        )}

        <form className="profile-form" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="profile-display-name" className="form-label">
              Display Name
            </label>
            <input
              id="profile-display-name"
              type="text"
              className="form-input"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Masukkan nama tampilan"
              maxLength={100}
              autoComplete="name"
              autoFocus
              disabled={loading}
            />
            <span className="form-hint">
              Nama ini tampil di sidebar, sapaan Dashboard, dan profil kamu.
            </span>
          </div>

          <div className="form-group">
            <label htmlFor="profile-email" className="form-label">
              Email
            </label>
            <input
              id="profile-email"
              type="email"
              className="form-input profile-input-readonly"
              value={user?.email || ""}
              readOnly
              tabIndex={-1}
              aria-readonly="true"
            />
            <span className="form-hint">
              Email terhubung ke akun dan tidak dapat diubah di sini.
            </span>
          </div>

          <div className="profile-modal-footer">
            <button
              type="button"
              className="btn-outline"
              onClick={onClose}
              disabled={loading}>
              Batal
            </button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
