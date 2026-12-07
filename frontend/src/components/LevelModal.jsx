import React, { useEffect } from "react";
import {
  READER_LEVELS,
  formatLevelRange,
  getLevelProgress,
  toSafePageCount,
} from "../utils/bookHelpers";
import "./LevelModal.css";

export default function LevelModal({ isOpen, onClose, metrics }) {
  const totalPagesRead = toSafePageCount(metrics?.totalPagesRead);
  const progress = getLevelProgress(totalPagesRead);
  const totalPagesLabel = totalPagesRead.toLocaleString("id-ID");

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

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.();
        }
      }}>
      <div
        className="modal level-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="level-modal-title">
        <div className="level-modal-header">
          <div>
            <p className="level-modal-eyebrow">Pencapaian Membaca</p>
            <h2 id="level-modal-title" className="modal-title">
              Level &amp; Title Pembaca
            </h2>
          </div>
          <button
            type="button"
            className="level-modal-close"
            onClick={onClose}
            aria-label="Tutup rincian level">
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

        <section className="level-summary-card" aria-label="Ringkasan level">
          <div className="level-summary-top">
            <div className="level-badge-large" aria-hidden="true">
              {progress.level}
            </div>
            <div className="level-summary-copy">
              <span className="level-summary-label">Level {progress.level}</span>
              <h3 className="level-summary-title">{progress.title}</h3>
              <p className="level-summary-pages">
                Total halaman terbaca:{" "}
                <strong>{totalPagesLabel} halaman</strong>
              </p>
            </div>
          </div>

          <div className="level-progress-track">
            <div
              className="level-progress-fill"
              style={{ width: `${progress.progressPercent}%` }}
            />
          </div>

          <div className="level-progress-meta">
            <span>{Math.round(progress.progressPercent)}% level selesai</span>
            <span>
              {progress.isMaxLevel
                ? "Level tertinggi tercapai"
                : `${progress.pagesToNext.toLocaleString("id-ID")} halaman lagi`}
            </span>
          </div>

          <p className="level-progress-hint">
            {progress.isMaxLevel
              ? "Luar biasa! Kamu sudah mencapai Level 10, level tertinggi di ReadTrack."
              : `Baca ${progress.pagesToNext.toLocaleString("id-ID")} halaman lagi untuk naik ke Level ${
                  progress.level + 1
                } — ${progress.next?.title}.`}
          </p>
        </section>

        <section className="level-table-section" aria-label="Daftar level">
          <h3 className="level-table-heading">Seluruh Level Pembaca</h3>
          <div className="level-table-wrap">
            <table className="level-table">
              <thead>
                <tr>
                  <th scope="col">Level</th>
                  <th scope="col">Title</th>
                  <th scope="col">Rentang Halaman</th>
                </tr>
              </thead>
              <tbody>
                {READER_LEVELS.map((item) => {
                  const isActive = item.level === progress.level;
                  return (
                    <tr
                      key={item.level}
                      className={isActive ? "level-row-active" : ""}>
                      <td>
                        <span className="level-table-level">{item.level}</span>
                      </td>
                      <td>
                        <span className="level-table-title">{item.title}</span>
                        {isActive && (
                          <span className="level-active-badge">Aktif</span>
                        )}
                      </td>
                      <td className="level-table-range">
                        {formatLevelRange(item)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
