import React, { useState, useEffect, useCallback, useMemo } from "react";
import { getBooks, getDashboard } from "./api";
import { ICONS } from "./utils/icons";
import { calculateReaderMetrics } from "./utils/bookHelpers";
import AuthPage from "./pages/AuthPage";
import DashboardPage from "./pages/DashboardPage";
import KoleksiPage from "./pages/KoleksiPage";
import SedangDibacaPage from "./pages/SedangDibacaPage";
import RiwayatPage from "./pages/RiwayatPage";
import DetailBukuPage from "./pages/DetailBukuPage";
import BookFormModal from "./components/BookFormModal";
import QuickGuideModal from "./components/QuickGuideModal";
import "./App.css";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: ICONS.dashboard },
  { id: "collection", label: "Koleksi Buku", icon: ICONS.koleksi },
  { id: "reading", label: "Sedang Dibaca", icon: ICONS.sedangDibaca },
  { id: "history", label: "Riwayat Membaca", icon: ICONS.riwayat },
];

function getStoredUser() {
  try {
    const raw = localStorage.getItem("readtrack_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [user, setUser] = useState(() => getStoredUser());
  const [activeTab, setActiveTab] = useState("dashboard");
  const [books, setBooks] = useState([]);
  const [stats, setStats] = useState(null);
  const [loadingData, setLoadingData] = useState(false);
  const [selectedBook, setSelectedBook] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);

  const userId = user?.id;

  const fetchUserData = useCallback(async () => {
    if (!userId) return;
    setLoadingData(true);
    try {
      const [booksData, dashboardData] = await Promise.all([
        getBooks(userId),
        getDashboard(userId),
      ]);

      const list = Array.isArray(booksData) ? booksData : [];
      setBooks(list);
      setStats(dashboardData || null);

      setSelectedBook((prev) =>
        prev ? list.find((item) => item.id === prev.id) || null : null,
      );
    } catch (err) {
      console.error("Gagal memuat data pengguna:", err);
    } finally {
      setLoadingData(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchUserData();
  }, [fetchUserData]);

  const metrics = useMemo(
    () => calculateReaderMetrics(books, stats),
    [books, stats],
  );

  const handleLoginSuccess = (loggedInUser) => {
    setUser(loggedInUser);
    setActiveTab("dashboard");
  };

  const handleLogout = () => {
    localStorage.removeItem("readtrack_user");
    setUser(null);
    setBooks([]);
    setStats(null);
    setSelectedBook(null);
    setActiveTab("dashboard");
  };

  const handleOpenBookDetail = (book) => {
    setSelectedBook(book);
    setActiveTab("detail");
  };

  const handleNavigate = (targetTab) => {
    if (targetTab === "guide") {
      setIsGuideModalOpen(true);
      return;
    }
    setActiveTab(targetTab);
  };

  if (!user) {
    return <AuthPage onLoginSuccess={handleLoginSuccess} />;
  }

  const fullName = user.full_name || "Aria Sastra";
  const initials = fullName
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  return (
    <div className="app-shell">
      {/* Sidebar Kiri Tetap */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <img
            src={ICONS.appLogo}
            alt="Logo ReadTrack"
            className="rt-brand-logo"
          />
          <span>ReadTrack</span>
        </div>

        <nav className="sidebar-nav" aria-label="Navigasi Utama">
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeTab === item.id ||
              (activeTab === "detail" && item.id === "collection");

            return (
              <button
                key={item.id}
                type="button"
                className={`sidebar-link ${isActive ? "active" : ""}`}
                onClick={() => setActiveTab(item.id)}>
                <img
                  src={item.icon}
                  alt=""
                  className="rt-icon rt-icon-md"
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Profil User + Level & Logout di Kiri Bawah */}
        <div className="rt-sidebar-bottom">
          <div className="sidebar-profile rt-profile-row">
            <div className="rt-avatar-fallback" aria-hidden="true">
              {initials || "U"}
            </div>

            <div className="rt-profile-meta">
              <div className="rt-profile-name" title={fullName}>
                {fullName}
              </div>
              <div className="rt-profile-rank">
                Level {metrics.userLevel} &bull; {metrics.rankTitle}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn-outline rt-logout-btn"
            onClick={handleLogout}>
            <img
              src={ICONS.logout}
              alt=""
              className="rt-icon rt-icon-sm"
              aria-hidden="true"
            />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Konten Utama */}
      <main className="main-content">
        {activeTab === "dashboard" && (
          <DashboardPage
            user={user}
            books={books}
            stats={stats}
            metrics={metrics}
            loading={loadingData}
            onNavigate={handleNavigate}
            onOpenAddModal={() => setIsAddModalOpen(true)}
            onSelectBook={handleOpenBookDetail}
          />
        )}

        {activeTab === "collection" && (
          <KoleksiPage
            books={books}
            metrics={metrics}
            loading={loadingData}
            onBooksChanged={fetchUserData}
            onOpenAddModal={() => setIsAddModalOpen(true)}
            onSelectBook={handleOpenBookDetail}
          />
        )}

        {activeTab === "reading" && (
          <SedangDibacaPage
            books={books}
            metrics={metrics}
            loading={loadingData}
            onBooksChanged={fetchUserData}
            onNavigate={handleNavigate}
            onSelectBook={handleOpenBookDetail}
          />
        )}

        {activeTab === "history" && (
          <RiwayatPage
            books={books}
            metrics={metrics}
            loading={loadingData}
            onSelectBook={handleOpenBookDetail}
          />
        )}

        {activeTab === "detail" && (
          <DetailBukuPage
            book={selectedBook}
            books={books}
            metrics={metrics}
            onBack={() => setActiveTab("collection")}
            onBooksChanged={fetchUserData}
          />
        )}
      </main>

      {/* Modal Global */}
      <BookFormModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={fetchUserData}
        user={user}
      />

      <QuickGuideModal
        isOpen={isGuideModalOpen}
        onClose={() => setIsGuideModalOpen(false)}
        onNavigate={handleNavigate}
        onOpenAddModal={() => setIsAddModalOpen(true)}
      />
    </div>
  );
}
