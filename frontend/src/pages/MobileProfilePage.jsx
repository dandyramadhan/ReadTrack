import React, { useEffect, useState } from "react";
import { changeUserPassword, updateUserProfile } from "../api";
import { toSafePageCount } from "../utils/bookHelpers";
import "./MobileProfilePage.css";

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
      <div className="mprofile-password-wrapper">
        <input
          id={id}
          type={visible ? "text" : "password"}
          className="form-input mprofile-password-input"
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          disabled={disabled}
        />
        <button
          type="button"
          className="mprofile-password-toggle"
          onClick={onToggle}
          aria-label={visible ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
          aria-pressed={visible}
          disabled={disabled}>
          <EyeIcon open={visible} />
        </button>
      </div>
    </div>
  );
}

function ChevronIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

export default function MobileProfilePage({
  user,
  stats = null,
  metrics,
  onSaved,
  onLogout,
}) {
  const [openSection, setOpenSection] = useState(null);
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [nameLoading, setNameLoading] = useState(false);
  const [nameError, setNameError] = useState("");
  const [nameSuccess, setNameSuccess] = useState("");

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
    setFullName(user?.full_name || "");
  }, [user?.full_name]);

  const totalBooks = stats?.total_books ?? 0;
  const finishedBooks = stats?.selesai_dibaca ?? 0;
  const totalPages = toSafePageCount(
    stats?.total_pages_read ?? metrics?.totalPagesRead,
  );

  const handleNameSubmit = async (event) => {
    event.preventDefault();
    setNameError("");
    setNameSuccess("");

    const trimmedName = fullName.trim();
    if (!trimmedName) {
      setNameError("Display name tidak boleh kosong.");
      return;
    }

    if (!user?.id) {
      setNameError("Data pengguna tidak ditemukan. Silakan login ulang.");
      return;
    }

    setNameLoading(true);
    try {
      const updatedUser = await updateUserProfile(user.id, trimmedName);
      onSaved?.(updatedUser);
      setNameSuccess("Display name berhasil diperbarui.");
      setOpenSection(null);
    } catch (err) {
      setNameError(
        err?.message || "Gagal menyimpan display name. Silakan coba lagi.",
      );
    } finally {
      setNameLoading(false);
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

  const initials = getInitials(user?.full_name);

  return (
    <div className="mprofile-page">
      <section className="card mprofile-identity" aria-label="Identitas akun">
        <div className="mprofile-avatar" aria-hidden="true">
          {initials}
        </div>
        <div className="mprofile-identity-copy">
          <h1 className="mprofile-name">{user?.full_name || "Nama Kamu"}</h1>
          <p className="mprofile-email">{user?.email || "email@contoh.com"}</p>
        </div>
        <button
          type="button"
          className="mprofile-edit-btn"
          onClick={() => {
            setNameError("");
            setNameSuccess("");
            setOpenSection("name");
          }}>
          Ubah
        </button>
      </section>

      <section className="mprofile-stats" aria-label="Statistik profil">
        <div className="mprofile-stat">
          <strong>{totalBooks}</strong>
          <span>Total Buku</span>
        </div>
        <div className="mprofile-stat">
          <strong>{finishedBooks}</strong>
          <span>Selesai</span>
        </div>
        <div className="mprofile-stat">
          <strong>{totalPages.toLocaleString("id-ID")}</strong>
          <span>Total Halaman</span>
        </div>
      </section>

      <p className="mprofile-section-label">AKUN</p>

      <section className="card mprofile-group" aria-label="Pengaturan akun">
        <button
          type="button"
          className="mprofile-row"
          onClick={() => {
            setNameError("");
            setNameSuccess("");
            setOpenSection(openSection === "name" ? null : "name");
          }}
          aria-expanded={openSection === "name"}>
          <span className="mprofile-row-icon" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              width="19"
              height="19"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round">
              <circle cx="12" cy="8" r="3.5" />
              <path d="M5 20a7 7 0 0 1 14 0" />
            </svg>
          </span>
          <span className="mprofile-row-copy">
            <strong>Data Diri</strong>
            <small>Ubah display name akunmu</small>
          </span>
          <span className="mprofile-chevron">
            <ChevronIcon />
          </span>
        </button>

        {openSection === "name" && (
          <div className="mprofile-panel">
            {nameError && (
              <div className="mprofile-alert mprofile-alert-error" role="alert">
                {nameError}
              </div>
            )}
            {nameSuccess && (
              <div
                className="mprofile-alert mprofile-alert-success"
                role="status">
                {nameSuccess}
              </div>
            )}
            <form className="mprofile-form" onSubmit={handleNameSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="mprofile-display-name" className="form-label">
                  Display Name
                </label>
                <input
                  id="mprofile-display-name"
                  type="text"
                  className="form-input"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Masukkan nama tampilan"
                  maxLength={100}
                  autoComplete="name"
                  disabled={nameLoading}
                />
              </div>
              <div className="mprofile-form-actions">
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setOpenSection(null)}
                  disabled={nameLoading}>
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={nameLoading}>
                  {nameLoading ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="mprofile-divider" />

        <button
          type="button"
          className="mprofile-row"
          onClick={() => {
            setPasswordError("");
            setPasswordSuccess("");
            setOpenSection(openSection === "security" ? null : "security");
          }}
          aria-expanded={openSection === "security"}>
          <span className="mprofile-row-icon" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              width="19"
              height="19"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round">
              <rect x="4" y="10" width="16" height="10" rx="2" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3" />
            </svg>
          </span>
          <span className="mprofile-row-copy">
            <strong>Keamanan</strong>
            <small>
              {isGoogleAccount
                ? "Akun terhubung dengan Google"
                : "Ganti kata sandi akun"}
            </small>
          </span>
          <span className="mprofile-chevron">
            <ChevronIcon />
          </span>
        </button>

        {openSection === "security" && (
          <div className="mprofile-panel">
            {isGoogleAccount ? (
              <div className="mprofile-google-info" role="note">
                <span className="mprofile-row-icon" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    width="19"
                    height="19"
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
                  <p className="mprofile-google-title">
                    Akun terhubung dengan Google
                  </p>
                  <p className="mprofile-google-text">
                    Akun ini menggunakan Google untuk masuk. Perubahan kata
                    sandi dilakukan melalui pengaturan akun Google Anda.
                  </p>
                </div>
              </div>
            ) : (
              <>
                {passwordError && (
                  <div
                    className="mprofile-alert mprofile-alert-error"
                    role="alert">
                    {passwordError}
                  </div>
                )}
                {passwordSuccess && (
                  <div
                    className="mprofile-alert mprofile-alert-success"
                    role="status">
                    {passwordSuccess}
                  </div>
                )}

                <form
                  className="mprofile-form"
                  onSubmit={handlePasswordSubmit}
                  noValidate>
                  <PasswordField
                    id="mprofile-current-password"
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
                    id="mprofile-new-password"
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
                    id="mprofile-confirm-password"
                    label="Konfirmasi Kata Sandi Baru"
                    value={confirmNewPassword}
                    onChange={(event) =>
                      setConfirmNewPassword(event.target.value)
                    }
                    placeholder="Ulangi kata sandi baru"
                    autoComplete="new-password"
                    visible={showConfirmNewPassword}
                    onToggle={() =>
                      setShowConfirmNewPassword((prev) => !prev)
                    }
                    disabled={passwordLoading}
                  />
                  <div className="mprofile-form-actions">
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
          </div>
        )}
      </section>

      <button type="button" className="mprofile-logout" onClick={onLogout}>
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
          <path d="M10 5H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h4" />
          <path d="M15 8l4 4-4 4M19 12H9" />
        </svg>
        <span>Keluar</span>
      </button>
    </div>
  );
}
