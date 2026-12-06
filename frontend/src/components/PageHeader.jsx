import React from "react";

export default function PageHeader({
  title,
  subtitle,
  level,
  formattedPages,
  showLevelBadge = true,
  backLabel,
  onBack,
  secondaryAction,
  primaryAction,
}) {
  const hasActions = showLevelBadge || secondaryAction || primaryAction;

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
                {showLevelBadge && (
                  <span
                    className="level-pill"
                    title="Level pembaca berdasarkan akumulasi halaman">
                    Level {level ?? 1} &bull; {formattedPages ?? "0"} Halaman
                  </span>
                )}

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
