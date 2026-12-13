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
import LevelModal from "./components/LevelModal";
import ProfileModal from "./components/ProfileModal";
import MobileHeader from "./components/MobileHeader";
import BottomNav from "./components/BottomNav";
import MobileHomePage from "./pages/MobileHomePage";
import MobileProfilePage from "./pages/MobileProfilePage";
import LogoutModal from "./components/LogoutModal";
import "./App.css";

const MOBILE_QUERY = "(max-width: 768px)";

function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;

    const mediaQuery = window.matchMedia(query);
    const handleChange = (event) => setMatches(event.matches);

    setMatches(mediaQuery.matches);
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, [query]);

  return matches;
}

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
  const [isLevelModalOpen, setIsLevelModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [detailProgressToken, setDetailProgressToken] = useState(0);
  const isMobile = useMediaQuery(MOBILE_QUERY);

  const userId = user?.id;

  useEffect(() => {
    if (!isMobile && activeTab === "profile") {
      setActiveTab("dashboard");
    }
  }, [isMobile, activeTab]);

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
    setIsLogoutModalOpen(false);
    setActiveTab("dashboard");
  };

  const handleProfileUpdated = (updatedUser) => {
    const mergedUser = { ...user, ...updatedUser };
    setUser(mergedUser);
    localStorage.setItem("readtrack_user", JSON.stringify(mergedUser));
  };

  const handleOpenBookDetail = (book, options = {}) => {
    setSelectedBook(book);
    setActiveTab("detail");
    if (options.openProgress) {
      setDetailProgressToken((token) => token + 1);
    } else {
      setDetailProgressToken(0);
    }
  };

  const handleBottomNavigate = (targetTab) => {
    if (targetTab === "profile") {
      setActiveTab("profile");
      return;
    }
    setActiveTab(targetTab);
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

  const navTab = activeTab === "detail" ? "collection" : activeTab;
  const activeNavIndex = Math.max(
    NAV_ITEMS.findIndex((item) => item.id === navTab),
    0,
  );

  return (
    <div className="app-shell">
      <MobileHeader />

      {/* Sidebar Kiri Tetap (desktop) */}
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
          <span
            className="sidebar-nav-indicator"
            style={{ transform: `translateY(${activeNavIndex * 46}px)` }}
            aria-hidden="true"
          />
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
                  className="rt-icon rt-icon-sm"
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
            <button
              type="button"
              className="rt-profile-main"
              onClick={() => setIsProfileModalOpen(true)}
              title="Edit Profil">
              <div className="rt-avatar-fallback" aria-hidden="true">
                {initials || "U"}
              </div>

              <div className="rt-profile-meta">
                <div className="rt-profile-name" title={fullName}>
                  {fullName}
                </div>
              </div>

              <img
                src={ICONS.edit}
                alt=""
                className="rt-profile-edit-icon"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              className="rt-profile-rank rt-profile-rank-btn"
              onClick={() => setIsLevelModalOpen(true)}
              title="Lihat rincian level dan title pembaca">
              Level {metrics.userLevel} &bull; {metrics.rankTitle}
            </button>
          </div>

          <button
            type="button"
            className="btn-outline rt-logout-btn"
            onClick={() => setIsLogoutModalOpen(true)}>
            <img
              src={ICONS.logout}
              alt=""
              className="rt-icon rt-icon-md"
              aria-hidden="true"
            />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Konten Utama */}
      <main className="main-content">
        <div className="page-transition" key={activeTab}>
          {activeTab === "dashboard" &&
            (isMobile ? (
              <MobileHomePage
                user={user}
                books={books}
                stats={stats}
                metrics={metrics}
                loading={loadingData}
                onNavigate={handleNavigate}
                onOpenAddModal={() => setIsAddModalOpen(true)}
                onSelectBook={handleOpenBookDetail}
                onUpdateProgress={(book) =>
                  handleOpenBookDetail(book, { openProgress: true })
                }
                onOpenLevelModal={() => setIsLevelModalOpen(true)}
              />
            ) : (
              <DashboardPage
                user={user}
                books={books}
                stats={stats}
                metrics={metrics}
                loading={loadingData}
                onNavigate={handleNavigate}
                onOpenAddModal={() => setIsAddModalOpen(true)}
                onSelectBook={handleOpenBookDetail}
                onOpenLevelModal={() => setIsLevelModalOpen(true)}
              />
            ))}

          {activeTab === "collection" && (
            <KoleksiPage
              books={books}
              metrics={metrics}
              loading={loadingData}
              onBooksChanged={fetchUserData}
              onOpenAddModal={() => setIsAddModalOpen(true)}
              onSelectBook={handleOpenBookDetail}
              onOpenLevelModal={() => setIsLevelModalOpen(true)}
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
              onOpenLevelModal={() => setIsLevelModalOpen(true)}
            />
          )}

          {activeTab === "history" && (
            <RiwayatPage
              books={books}
              metrics={metrics}
              loading={loadingData}
              onSelectBook={handleOpenBookDetail}
              onOpenLevelModal={() => setIsLevelModalOpen(true)}
            />
          )}

          {activeTab === "detail" && (
            <DetailBukuPage
              book={selectedBook}
              books={books}
              metrics={metrics}
              onBack={() => setActiveTab("collection")}
              onBooksChanged={fetchUserData}
              onOpenLevelModal={() => setIsLevelModalOpen(true)}
              openProgressToken={detailProgressToken}
            />
          )}

          {activeTab === "profile" && isMobile && (
            <MobileProfilePage
              user={user}
              stats={stats}
              metrics={metrics}
              onSaved={handleProfileUpdated}
              onLogout={() => setIsLogoutModalOpen(true)}
            />
          )}
        </div>
      </main>

      <BottomNav
        activeTab={activeTab}
        onNavigate={handleBottomNavigate}
        onAdd={() => setIsAddModalOpen(true)}
      />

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

      <LevelModal
        isOpen={isLevelModalOpen}
        onClose={() => setIsLevelModalOpen(false)}
        metrics={metrics}
      />

      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        user={user}
        onSaved={handleProfileUpdated}
      />

      <LogoutModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleLogout}
        userName={fullName}
      />
    </div>
  );
}
