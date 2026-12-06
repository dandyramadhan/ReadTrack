import React, { useEffect } from "react";
import { ICONS } from "../utils/icons";
import "./QuickGuideModal.css";

const GUIDE_STEPS = [
  {
    number: "01",
    title: "Build your library",
    description:
      "Tambahkan Judul dan Total Halaman lebih dari nol. Penulis dan Kategori membantu Anda untuk menemukan buku-buku tersebut.",
    actionLabel: "Add a book",
    actionKey: "add_book",
    icon: ICONS.koleksi,
  },
  {
    number: "02",
    title: "Start a book",
    description:
      "Buka buku yang ditandai Belum Dibaca, lalu pilih Mulai Membaca. Tanggal mulai membaca Anda akan disimpan.",
    actionLabel: "Explore collection",
    actionKey: "collection",
    icon: ICONS.sedangDibaca,
  },
  {
    number: "03",
    title: "Keep your progress current",
    description:
      "Gunakan Update Progress untuk menyimpan halaman terakhir yang kamu baca. Progress dihitung dari Halaman yang dibaca dibagi Total Halaman.",
    actionLabel: "View active reading",
    actionKey: "reading",
    icon: ICONS.edit,
  },
  {
    number: "04",
    title: "Finish and reflect",
    description:
      "Menuju halaman terakhir atau secara langsung tandai buku 'Selesai dibaca'. Buku tersebut akan tercatat tanggal selesai dibacanya dan ditambahkan ke riwayat membaca.",
    actionLabel: "View history",
    actionKey: "history",
    icon: ICONS.statSelesai,
  },
];

export default function QuickGuideModal({
  isOpen,
  onClose,
  onNavigate,
  onOpenAddModal,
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

  const handleStepAction = (actionKey) => {
    onClose();
    if (actionKey === "add_book") {
      onOpenAddModal?.();
    } else {
      onNavigate?.(actionKey);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-guide-title"
      onClick={onClose}>
      <div className="modal qg-modal" onClick={(e) => e.stopPropagation()}>
        <div className="qg-header">
          <div>
            <h2 id="quick-guide-title" className="modal-title">
              Quick Guide
            </h2>
            <p className="card-subtitle">
              Panduan singkat untuk aplikasi ReadTrack.
            </p>
          </div>

          <button type="button" className="btn-outline" onClick={onClose}>
            &larr; Kembali ke Dashboard
          </button>
        </div>

        <div className="qg-grid">
          {GUIDE_STEPS.map((step) => (
            <article key={step.number} className="card qg-step-card">
              <div className="qg-step-top">
                <span className="qg-step-number">{step.number}</span>
                <span className="qg-step-icon-box" aria-hidden="true">
                  <img src={step.icon} alt="" className="rt-icon rt-icon-md" />
                </span>
              </div>

              <h3 className="qg-step-title">{step.title}</h3>
              <p className="qg-step-desc">{step.description}</p>

              <div className="qg-step-footer">
                <button
                  type="button"
                  className="btn-outline qg-step-btn"
                  onClick={() => handleStepAction(step.actionKey)}>
                  {step.actionLabel}
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
