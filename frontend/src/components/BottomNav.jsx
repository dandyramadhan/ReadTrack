import React from "react";
import "./BottomNav.css";

const NAV_ITEMS = [
  {
    id: "dashboard",
    label: "Beranda",
    icon: (
      <svg
        viewBox="0 0 24 24"
        width="22"
        height="22"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true">
        <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z" />
      </svg>
    ),
  },
  {
    id: "collection",
    label: "Koleksi",
    icon: (
      <svg
        viewBox="0 0 24 24"
        width="22"
        height="22"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true">
        <path d="M5 4.5h4a2 2 0 0 1 2 2V20a2 2 0 0 0-2-2H5V4.5Z" />
        <path d="M19 4.5h-4a2 2 0 0 0-2 2V20a2 2 0 0 1 2-2h4V4.5Z" />
      </svg>
    ),
  },
  {
    id: "add",
    label: "Tambah",
    icon: (
      <svg
        viewBox="0 0 24 24"
        width="22"
        height="22"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        aria-hidden="true">
        <path d="M12 5v14M5 12h14" />
      </svg>
    ),
  },
  {
    id: "profile",
    label: "Profil",
    icon: (
      <svg
        viewBox="0 0 24 24"
        width="22"
        height="22"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true">
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 20a7 7 0 0 1 14 0" />
      </svg>
    ),
  },
];

function isNavActive(itemId, activeTab) {
  if (itemId === "dashboard") {
    return ["dashboard", "reading", "history"].includes(activeTab);
  }
  if (itemId === "collection") {
    return ["collection", "detail"].includes(activeTab);
  }
  return itemId === activeTab;
}

export default function BottomNav({ activeTab, onNavigate, onAdd }) {
  return (
    <nav className="mobile-bottom-nav" aria-label="Navigasi utama mobile">
      {NAV_ITEMS.map((item) => {
        const isAdd = item.id === "add";
        const isActive = !isAdd && isNavActive(item.id, activeTab);

        return (
          <button
            key={item.id}
            type="button"
            className={`mobile-nav-item ${isActive ? "active" : ""}`}
            onClick={() => {
              if (isAdd) {
                onAdd?.();
              } else {
                onNavigate?.(item.id);
              }
            }}
            aria-current={isActive ? "page" : undefined}
            aria-label={item.label}>
            {item.icon}
            <span className="mobile-nav-label">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
