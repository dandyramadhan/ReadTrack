import React, { useEffect } from "react";
import "./BookModal.css";

export default function LogoutModal({
  isOpen,
  onClose,
  onConfirm,
  userName = "",
}) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-modal-title"
      onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="logout-modal-title" className="modal-title">
            Konfirmasi Logout
          </h2>
        </div>

        <div className="modal-body stack" style={{ gap: 8, fontSize: 14 }}>
          <p>
            Apakah Anda yakin ingin keluar
            {userName ? (
              <>
                {" "}
                dari akun <strong>{userName}</strong>
              </>
            ) : (
              " dari akun ini"
            )}
            ?
          </p>
          <p className="text-secondary" style={{ fontSize: 14 }}>
            Anda perlu login kembali untuk mengakses rak buku dan progres
            membaca.
          </p>
        </div>

        <div className="bm-actions" style={{ marginTop: 22 }}>
          <button type="button" className="btn-outline" onClick={onClose}>
            Batal
          </button>
          <button type="button" className="bm-btn-danger" onClick={onConfirm}>
            Ya, Logout
          </button>
        </div>
      </div>
    </div>
  );
}
