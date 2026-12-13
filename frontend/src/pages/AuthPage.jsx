import React, { useState } from "react";
import { useGoogleLogin } from "@react-oauth/google";
import * as api from "../api";
import { ICONS } from "../utils/icons";
import googleLogo from "../assets/icons/google_logo.png";
import "./AuthPage.css";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

function EyeIcon({ open }) {
  return open ? (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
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
      width="20"
      height="20"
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
}) {
  return (
    <div className="auth-field">
      <label htmlFor={id} className="auth-label">
        {label} <span className="auth-required">*</span>
      </label>
      <div className="auth-password-wrapper">
        <input
          id={id}
          type={visible ? "text" : "password"}
          className="auth-input auth-input-password"
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          required
          autoComplete={autoComplete}
        />
        <button
          type="button"
          className="auth-toggle-pw"
          onClick={onToggle}
          aria-label={visible ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
          aria-pressed={visible}
          title={visible ? "Sembunyikan kata sandi" : "Lihat kata sandi"}>
          <EyeIcon open={visible} />
        </button>
      </div>
    </div>
  );
}

function GoogleAuthButton({
  mode,
  googleLoading,
  setGoogleLoading,
  onError,
  onResetFeedback,
  onLoginSuccess,
}) {
  const googleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      onResetFeedback();
      setGoogleLoading(true);
      try {
        const accessToken = tokenResponse?.access_token;
        if (!accessToken) {
          throw new Error("Token Google tidak ditemukan.");
        }

        const userData = await api.loginWithGoogle(accessToken);
        localStorage.setItem("readtrack_user", JSON.stringify(userData));

        if (onLoginSuccess) {
          onLoginSuccess(userData);
        }
      } catch (err) {
        onError(
          err?.message || "Gagal masuk dengan akun Google. Silakan coba lagi.",
        );
      } finally {
        setGoogleLoading(false);
      }
    },
    onError: () => {
      setGoogleLoading(false);
      onError("Login Google dibatalkan atau gagal. Silakan coba lagi.");
    },
    onNonOAuthError: (nonOAuthError) => {
      setGoogleLoading(false);
      if (nonOAuthError?.type === "popup_failed_to_open") {
        onError(
          "Popup Google diblokir oleh browser. Klik ikon pop-up di ujung kanan address bar untuk mengizinkannya, lalu coba lagi.",
        );
      } else {
        onError("Jendela login Google ditutup sebelum proses selesai.");
      }
    },
  });

  const handleClick = () => {
    onResetFeedback();
    setGoogleLoading(true);
    googleLogin();
  };

  return (
    <button
      type="button"
      className="auth-google-btn"
      onClick={handleClick}
      disabled={googleLoading}>
      <img
        src={googleLogo}
        alt=""
        className="rt-icon rt-icon-md"
        aria-hidden="true"
      />
      <span>
        {googleLoading
          ? "Menghubungkan ke Google..."
          : mode === "login"
            ? "Login with Google"
            : "Sign up with Google"}
      </span>
    </button>
  );
}

export default function AuthPage({ onLoginSuccess }) {
  const [mode, setMode] = useState("login"); // 'login' | 'register'
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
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
    setShowPassword(false);
    setShowConfirmPassword(false);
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

        if (registerFn.length >= 3) {
          await registerFn(trimmedName, trimmedEmail, password);
        } else {
          await registerFn({
            full_name: trimmedName,
            email: trimmedEmail,
            password,
          });
        }

        setMode("login");
        setEmail(trimmedEmail);
        setPassword("");
        setConfirmPassword("");
        setShowPassword(false);
        setShowConfirmPassword(false);
        setSuccessMsg("Registrasi berhasil! Silakan masuk dengan akun Anda.");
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

          <PasswordField
            id="auth-password"
            label="Kata Sandi"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Masukkan kata sandi"
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            visible={showPassword}
            onToggle={() => setShowPassword((prev) => !prev)}
          />

          {mode === "register" && (
            <PasswordField
              id="auth-confirm-password"
              label="Ulangi Kata Sandi"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi kata sandi"
              autoComplete="new-password"
              visible={showConfirmPassword}
              onToggle={() => setShowConfirmPassword((prev) => !prev)}
            />
          )}

          <button
            type="submit"
            className="auth-submit-btn"
            disabled={loading || googleLoading}>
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

        {GOOGLE_CLIENT_ID ? (
          <GoogleAuthButton
            mode={mode}
            googleLoading={googleLoading}
            setGoogleLoading={setGoogleLoading}
            onError={setError}
            onResetFeedback={resetFeedback}
            onLoginSuccess={onLoginSuccess}
          />
        ) : (
          <button
            type="button"
            className="auth-google-btn"
            onClick={() =>
              setError(
                "Mohon Maaf, Google Client ID belum dikonfigurasi.",
              )
            }>
            <img
              src={googleLogo}
              alt=""
              className="rt-icon rt-icon-md"
              aria-hidden="true"
            />
            <span>
              {mode === "login" ? "Login with Google" : "Sign up with Google"}
            </span>
          </button>
        )}

        <p className="auth-google-privacy">
          Dengan masuk menggunakan Google, ReadTrack hanya membaca nama dan
          alamat email Anda untuk keperluan autentikasi akun. Kami tidak
          mengakses data pribadi lainnya.
        </p>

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
