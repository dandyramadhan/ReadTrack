import React from "react";
import { getReaderRank } from "../utils/bookHelpers";

export default function PageHeader({
  title,
  subtitle,
  level,
  rankTitle,
  formattedPages,
  showLevelBadge = true,
  onLevelClick,
  backLabel,
  onBack,
  secondaryAction,
  primaryAction,
}) {
  const hasActions = showLevelBadge || secondaryAction || primaryAction;
  const numericLevel = Number(level);
  const safeLevel =
    Number.isFinite(numericLevel) && numericLevel >= 1
      ? Math.min(Math.floor(numericLevel), 10)
      : 1;
  const readerTitle = rankTitle || getReaderRank(safeLevel);
  const levelLabel = `Level ${safeLevel} • ${readerTitle} • ${formattedPages ?? "0"} Halaman`;

  return (
    <div className="stack" style={{ marginBottom: 28 }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="page-subtitle">{subtitle}</p>}
        </div>

        {hasActions && (
          <div className="page-actions">
            {(showLevelBadge || secondaryAction) && (
              <div className="row" style={{ flexWrap: "wrap", gap: 10 }}>
                {showLevelBadge &&
                  (onLevelClick ? (
                    <button
                      type="button"
                      className="level-pill level-pill-clickable"
                      onClick={onLevelClick}
                      title="Lihat rincian level dan title pembaca">
                      <span className="level-pill-dot" aria-hidden="true" />
                      <span>{levelLabel}</span>
                    </button>
                  ) : (
                    <span
                      className="level-pill"
                      title="Level pembaca berdasarkan akumulasi halaman">
                      {levelLabel}
                    </span>
                  ))}

                {secondaryAction && (
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={secondaryAction.onClick}>
                    {secondaryAction.label}
                  </button>
                )}
              </div>
            )}

            {primaryAction && (
              <button
                type="button"
                className="btn-primary"
                onClick={primaryAction.onClick}>
                {primaryAction.icon && <span>{primaryAction.icon}</span>}
                <span>{primaryAction.label}</span>
              </button>
            )}
          </div>
        )}
      </header>

      {backLabel && onBack && (
        <div>
          <button type="button" className="btn-outline" onClick={onBack}>
            <span aria-hidden="true">&larr;</span> {backLabel}
          </button>
        </div>
      )}
    </div>
  );
}
