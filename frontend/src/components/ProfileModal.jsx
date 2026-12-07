import React, { useEffect, useState } from "react";
import { changeUserPassword, updateUserProfile } from "../api";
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

function EyeIcon({ open }) {
  return open ? (
    <svg
      viewBox="0 0 24 24"
      width="19"
      height="19"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.75" />
    </svg>
  ) : (
    <svg
      viewBox="0 0 24 24"
      width="19"
      height="19"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <path d="M3 3l18 18" />
      <path d="M10.6 5.7A10.9 10.9 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17.6 17.6 0 0 1-3.1 3.9" />
      <path d="M6.5 6.9A17.4 17.4 0 0 0 2.5 12s3.5 6.5 9.5 6.5a10.6 10.6 0 0 0 4.4-.95" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  visible,
  onToggle,
  disabled,
}) {
  return (
    <div className="form-group">
      <label htmlFor={id} className="form-label">
        {label}
      </label>
      <div className="profile-password-wrapper">
        <input
          id={id}
          type={visible ? "text" : "password"}
          className="form-input profile-password-input"
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          disabled={disabled}
        />
        <button
          type="button"
          className="profile-password-toggle"
          onClick={onToggle}
          aria-label={visible ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
          aria-pressed={visible}
          title={visible ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
          disabled={disabled}>
          <EyeIcon open={visible} />
        </button>
      </div>
    </div>
  );
}

export default function ProfileModal({ isOpen, onClose, user, onSaved }) {
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  const isGoogleAccount = user?.auth_provider === "google";

  useEffect(() => {
    if (!isOpen) return;

    setFullName(user?.full_name || "");
    setError("");
    setLoading(false);
  }, [isOpen, user?.full_name]);

  useEffect(() => {
    if (!isOpen) return;

    setCurrentPassword("");
    setNewPassword("");
    setConfirmNewPassword("");
    setShowCurrentPassword(false);
    setShowNewPassword(false);
    setShowConfirmNewPassword(false);
    setPasswordError("");
    setPasswordSuccess("");
    setPasswordLoading(false);
  }, [isOpen]);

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

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setPasswordError("Semua kolom kata sandi wajib diisi.");
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError("Kata sandi baru minimal terdiri dari 6 karakter.");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordError("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }

    if (newPassword === currentPassword) {
      setPasswordError(
        "Kata sandi baru tidak boleh sama dengan kata sandi saat ini.",
      );
      return;
    }

    if (!user?.id) {
      setPasswordError("Data pengguna tidak ditemukan. Silakan login ulang.");
      return;
    }

    setPasswordLoading(true);
    try {
      const response = await changeUserPassword(
        user.id,
        currentPassword,
        newPassword,
        confirmNewPassword,
      );

      setPasswordSuccess(
        response?.detail || "Kata sandi berhasil diperbarui.",
      );
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setShowConfirmNewPassword(false);
    } catch (err) {
      setPasswordError(
        err?.message || "Gagal mengganti kata sandi. Silakan coba lagi.",
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget && !loading && !passwordLoading) {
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
            disabled={loading || passwordLoading}>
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
            <p className="profile-avatar-name">
              {fullName.trim() || "Nama Kamu"}
            </p>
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

        <section className="profile-password-section" aria-labelledby="profile-password-title">
          <div className="profile-section-heading">
            <h3 id="profile-password-title" className="profile-section-title">
              Ganti Kata Sandi
            </h3>
            <p className="profile-section-desc">
              Perbarui kata sandi akun email Anda secara berkala agar tetap aman.
            </p>
          </div>

          {isGoogleAccount ? (
            <div className="profile-google-info" role="note">
              <span className="profile-google-info-icon" aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round">
                  <rect x="4" y="10" width="16" height="10" rx="2" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                </svg>
              </span>
              <div>
                <p className="profile-google-info-title">
                  Akun terhubung dengan Google
                </p>
                <p className="profile-google-info-text">
                  Akun ini menggunakan Google untuk masuk. Perubahan kata sandi
                  dilakukan melalui pengaturan akun Google Anda.
                </p>
              </div>
            </div>
          ) : (
            <>
              {passwordError && (
                <div className="profile-alert profile-alert-error" role="alert">
                  {passwordError}
                </div>
              )}

              {passwordSuccess && (
                <div
                  className="profile-alert profile-alert-success"
                  role="status">
                  {passwordSuccess}
                </div>
              )}

              <form
                className="profile-password-form"
                onSubmit={handlePasswordSubmit}
                noValidate>
                <PasswordField
                  id="profile-current-password"
                  label="Kata Sandi Saat Ini"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  placeholder="Masukkan kata sandi saat ini"
                  autoComplete="current-password"
                  visible={showCurrentPassword}
                  onToggle={() => setShowCurrentPassword((prev) => !prev)}
                  disabled={passwordLoading}
                />

                <PasswordField
                  id="profile-new-password"
                  label="Kata Sandi Baru"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder="Minimal 6 karakter"
                  autoComplete="new-password"
                  visible={showNewPassword}
                  onToggle={() => setShowNewPassword((prev) => !prev)}
                  disabled={passwordLoading}
                />

                <PasswordField
                  id="profile-confirm-password"
                  label="Konfirmasi Kata Sandi Baru"
                  value={confirmNewPassword}
                  onChange={(event) =>
                    setConfirmNewPassword(event.target.value)
                  }
                  placeholder="Ulangi kata sandi baru"
                  autoComplete="new-password"
                  visible={showConfirmNewPassword}
                  onToggle={() => setShowConfirmNewPassword((prev) => !prev)}
                  disabled={passwordLoading}
                />

                <div className="profile-password-actions">
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={passwordLoading}>
                    {passwordLoading
                      ? "Memperbarui..."
                      : "Perbarui Kata Sandi"}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
