import React, { useState } from "react";
import * as api from "../api";
import { ICONS } from "../utils/icons";
import "./AuthPage.css";

export default function AuthPage({ onLoginSuccess }) {
  const [mode, setMode] = useState("login"); // 'login' | 'register'
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const resetFeedback = () => {
    setError("");
    setSuccessMsg("");
  };

  const switchMode = (targetMode) => {
    setMode(targetMode);
    resetFeedback();
    setPassword("");
    setConfirmPassword("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    resetFeedback();

    const trimmedEmail = email.trim();
    const trimmedName = fullName.trim();

    if (!trimmedEmail || !password) {
      setError("Email dan kata sandi wajib diisi.");
      return;
    }

    if (mode === "register") {
      if (!trimmedName) {
        setError("Nama lengkap wajib diisi.");
        return;
      }
      if (password.length < 6) {
        setError("Kata sandi minimal terdiri dari 6 karakter.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Konfirmasi kata sandi tidak cocok.");
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const loginFn =
          api.loginUser ||
          api.login ||
          api.default?.loginUser ||
          api.default?.login;

        if (typeof loginFn !== "function") {
          throw new Error("Fungsi login tidak ditemukan di api.js.");
        }

        const response =
          loginFn.length >= 2
            ? await loginFn(trimmedEmail, password)
            : await loginFn({ email: trimmedEmail, password });

        const userData = response?.user || response;
        localStorage.setItem("readtrack_user", JSON.stringify(userData));

        if (onLoginSuccess) {
          onLoginSuccess(userData);
        }
      } else {
        const registerFn =
          api.registerUser ||
          api.register ||
          api.default?.registerUser ||
          api.default?.register;

        if (typeof registerFn !== "function") {
          throw new Error("Fungsi register tidak ditemukan di api.js.");
        }

        const response =
          registerFn.length >= 3
            ? await registerFn(trimmedName, trimmedEmail, password)
            : await registerFn({
                full_name: trimmedName,
                email: trimmedEmail,
                password,
              });

        const userData = response?.user || response;

        if (
          userData &&
          (userData.id || userData.email || userData.access_token)
        ) {
          localStorage.setItem("readtrack_user", JSON.stringify(userData));
          if (onLoginSuccess) {
            onLoginSuccess(userData);
          }
        } else {
          setSuccessMsg(
            "Akun berhasil dibuat! Silakan masuk menggunakan akun Anda.",
          );
          setMode("login");
          setPassword("");
          setConfirmPassword("");
        }
      }
    } catch (err) {
      const detail =
        err?.response?.data?.detail ||
        err?.detail ||
        err?.message ||
        "Terjadi kesalahan saat memproses permintaan.";
      setError(
        typeof detail === "string" ? detail : "Gagal memproses autentikasi.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = () => {
    resetFeedback();
    setError(
      "Autentikasi Google belum dihubungkan ke backend lokal. Silakan gunakan Email & Kata Sandi.",
    );
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <img
            src={ICONS.appLogo}
            alt="Logo ReadTrack"
            className="auth-brand-logo"
          />
          <span className="auth-brand-name">ReadTrack</span>
        </div>

        <h1 className="auth-title">
          {mode === "login" ? "Masuk ke Akun" : "Daftar Akun Baru"}
        </h1>

        {error && (
          <div className="auth-alert auth-alert-error" role="alert">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="auth-alert auth-alert-success" role="status">
            {successMsg}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {mode === "register" && (
            <div className="auth-field">
              <label htmlFor="auth-fullname" className="auth-label">
                Nama Lengkap <span className="auth-required">*</span>
              </label>
              <input
                id="auth-fullname"
                type="text"
                className="auth-input"
                placeholder="Contoh: Aria Sastra"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                autoComplete="name"
              />
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="auth-email" className="auth-label">
              Email <span className="auth-required">*</span>
            </label>
            <input
              id="auth-email"
              type="email"
              className="auth-input"
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="auth-field">
            <label htmlFor="auth-password" className="auth-label">
              Kata Sandi <span className="auth-required">*</span>
            </label>
            <div className="auth-password-wrapper">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                className="auth-input auth-input-password"
                placeholder="Masukkan kata sandi"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
              />
              <button
                type="button"
                className="auth-toggle-pw"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"
                }>
                {showPassword ? "Sembunyikan" : "Lihat"}
              </button>
            </div>
          </div>

          {mode === "register" && (
            <div className="auth-field">
              <label htmlFor="auth-confirm-password" className="auth-label">
                Ulangi Kata Sandi <span className="auth-required">*</span>
              </label>
              <input
                id="auth-confirm-password"
                type={showPassword ? "text" : "password"}
                className="auth-input"
                placeholder="Ulangi kata sandi"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>
          )}

          <button type="submit" className="auth-submit-btn" disabled={loading}>
            {loading
              ? "Memproses..."
              : mode === "login"
                ? "Masuk"
                : "Daftar Akun"}
          </button>
        </form>

        <div className="auth-divider">
          <span>or</span>
        </div>

        <button
          type="button"
          className="auth-google-btn"
          onClick={handleGoogleAuth}>
          <img
            src={ICONS.google}
            alt=""
            className="rt-icon rt-icon-md"
            aria-hidden="true"
          />
          <span>
            {mode === "login" ? "Login with Google" : "sign up with Google"}
          </span>
        </button>

        <p className="auth-switch-text">
          {mode === "login" ? (
            <>
              Belum punya akun?{" "}
              <button
                type="button"
                className="auth-switch-link"
                onClick={() => switchMode("register")}>
                Daftar sekarang
              </button>
            </>
          ) : (
            <>
              Sudah punya akun?{" "}
              <button
                type="button"
                className="auth-switch-link"
                onClick={() => switchMode("login")}>
                Masuk ke akun
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
