import { useState, useEffect, useCallback } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import "../../shared/i18n";
import {
  Bell,
  BriefcaseBusiness,
  ChevronDown,
  CircleHelp,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  UserRound,
  X,
} from "lucide-react";
import ErrorMessage from "../../shared/components/ErrorMessage";
import { useAuth } from "../../features/auth";
import { routes } from "../../shared/routing/routes";
import NavbarBrand from "./navigation/NavbarBrand";
import NavbarActions from "./navigation/NavbarActions";
import { publicNavigationLinks, publicAnchorLinks } from "../navigation";
import { getUnreadNotificationCount } from "../../features/notifications/api/notificationService";
import { useAsyncData } from "../../shared/hooks/useAsyncData";

interface HeaderProps {
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
}

export default function Header({
  sidebarCollapsed = false,
  onToggleSidebar,
}: HeaderProps) {
  const { t } = useTranslation();
  const {
    user,
    isAuthenticated,
    isLoading,
    isAdmin,
    isHotelManager,
    isCustomer,
    logout,
  } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [logoutError, setLogoutError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const fetchUnreadNotifications = useCallback(
    () => getUnreadNotificationCount(),
    [],
  );
  const unreadNotifications = useAsyncData<number>({
    fetchData: fetchUnreadNotifications,
    fallbackError: "Notification count unavailable.",
    initialData: 0,
    enabled: isAuthenticated,
  });
  const loadUnreadNotifications = unreadNotifications.load;

  useEffect(() => {
    const refreshUnreadCount = () => {
      void loadUnreadNotifications();
    };
    window.addEventListener("notifications:changed", refreshUnreadCount);
    return () =>
      window.removeEventListener("notifications:changed", refreshUnreadCount);
  }, [loadUnreadNotifications]);

  useEffect(() => {
    if (!menuOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  function handleMenuToggle() {
    if (window.innerWidth < 1024) {
      setMenuOpen((open) => !open);
      return;
    }
    onToggleSidebar?.();
  }

  const linkClass = (path: string) =>
    `relative whitespace-nowrap px-0 py-5 text-[14px] font-semibold transition-colors ${
      location.pathname === path
        ? "text-[#783200] after:absolute after:bottom-4 after:left-0 after:h-[2px] after:w-full after:bg-[#c84b09]"
        : "text-[#52525b] hover:text-[#18181b]"
    }`;

  async function handleLogout() {
    setLogoutError("");

    try {
      await logout();
      closeMenu();
      navigate(routes.login);
    } catch (error) {
      setLogoutError(
        error instanceof Error ? error.message : "Unable to log out.",
      );
    }
  }

  const publicLinks = (
    <>
      {publicNavigationLinks.map((link) => (
        <Link
          key={link.to}
          to={link.to}
          onClick={closeMenu}
          className={linkClass(link.to)}
        >
          {link.to === routes.hotels ? t("nav.searchHotels") : link.label}
        </Link>
      ))}
      {publicAnchorLinks.map((link) => (
        <Link
          key={link.to}
          to={link.to}
          onClick={closeMenu}
          aria-current={
            (link.to === routes.contact ||
              link.to === routes.about ||
              link.to === routes.faq) &&
            location.pathname === link.to
              ? "page"
              : undefined
          }
          className={
            link.to === routes.contact ||
            link.to === routes.about ||
            link.to === routes.faq
              ? linkClass(link.to)
              : "whitespace-nowrap py-5 text-[14px] font-semibold text-[#52525b] transition-colors hover:text-[#18181b]"
          }
        >
          {link.label}
        </Link>
      ))}
    </>
  );

  const authenticatedLinks = (
    <>
      <Link
        to={routes.dashboard}
        onClick={closeMenu}
        className={linkClass(routes.dashboard)}
      >
        {t("nav.dashboard")}
      </Link>
      <Link
        to={routes.notifications}
        onClick={closeMenu}
        className={linkClass(routes.notifications)}
      >
        {t("nav.notifications")}
      </Link>
      <Link
        to={routes.profile}
        onClick={closeMenu}
        className={linkClass(routes.profile)}
      >
        {t("nav.profile")}
      </Link>

      {isCustomer && (
        <>
          <Link
            to={routes.myBookings}
            onClick={closeMenu}
            className={linkClass(routes.myBookings)}
          >
            {t("nav.bookings")}
          </Link>
          <Link
            to={routes.myFavorites}
            onClick={closeMenu}
            className={linkClass(routes.myFavorites)}
          >
            {t("nav.favorites")}
          </Link>
        </>
      )}

      {(isAdmin || isHotelManager) && (
        <Link
          to={routes.myHotels}
          onClick={closeMenu}
          className={linkClass(routes.myHotels)}
        >
          {t("nav.hotels")}
        </Link>
      )}
    </>
  );

  if (isAuthenticated && !isLoading) {
    const isSidebarPage =
      location.pathname === routes.dashboard ||
      location.pathname === routes.notifications ||
      location.pathname === routes.myBookings ||
      location.pathname === routes.myFavorites ||
      location.pathname === routes.myHotels ||
      location.pathname === routes.profile ||
      location.pathname === routes.accountSettings;

    if (!isSidebarPage) {
      return (
        <header className="sticky top-0 z-40 h-16 border-b border-[#e4e4e7] bg-white">
          <div className="relative mx-auto flex h-full w-full items-center justify-between px-6">
            <NavbarBrand onNavigate={closeMenu} />
            <nav className="hidden items-center gap-6 lg:flex">
              {authenticatedLinks}
            </nav>
            <div className="hidden shrink-0 items-center gap-3 lg:flex">
              <NavbarActions
                isLoading={false}
                isAuthenticated
                onLogout={handleLogout}
              />
            </div>
            <button
              type="button"
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#52525b] hover:bg-[#f4f4f5] lg:hidden"
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
            {menuOpen && (
              <nav className="absolute inset-x-0 top-full flex flex-col gap-1 border-b border-[#e4e4e7] bg-white p-5 shadow-lg lg:hidden" aria-label="Mobile navigation">
                {authenticatedLinks}
                <NavbarActions
                  isLoading={false}
                  isAuthenticated
                  onLogout={handleLogout}
                  mobile
                  onNavigate={closeMenu}
                />
              </nav>
            )}
          </div>
          {logoutError && (
            <div className="absolute right-6 top-full z-50 mt-2">
              <ErrorMessage
                message={logoutError}
                className="text-sm text-red-600"
              />
            </div>
          )}
        </header>
      );
    }

    const sidebarLinkClass = (path: string) =>
      `flex h-10 items-center gap-3 rounded-lg px-3 text-[12px] font-semibold transition ${
        location.pathname === path
          ? "bg-[#fff7ed] text-[#c84b09]"
          : "text-[#52525b] hover:bg-[#f4f4f5] hover:text-[#18181b]"
      }`;

    return (
      <>
        <header className="sticky top-0 z-40 flex h-[64px] items-center border-b border-[#e4e4e7] bg-white px-4">
          <button type="button" aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={handleMenuToggle} className="mr-3 flex h-9 w-9 items-center justify-center rounded-lg text-[#52525b] hover:bg-[#f4f4f5}">
            <Menu size={19} />
          </button>
          <NavbarBrand onNavigate={closeMenu} />
          <div className="ml-5 hidden items-center border-l border-[#e4e4e7] pl-5 text-[11px] text-[#71717a] sm:flex">
            <span>{isAdmin ? "Administrator Portal" : isHotelManager ? "Hotel Manager Portal" : "Customer Portal"}</span>
            <span className="mx-2 text-[#a1a1aa]">/</span>
            <span className="font-semibold text-[#18181b]">{location.pathname === routes.dashboard ? t("nav.dashboard") : location.pathname === routes.notifications ? t("nav.notifications") : location.pathname === routes.profile ? t("nav.profile") : location.pathname === routes.accountSettings ? t("nav.settings") : "Rezerv"}</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Link to={routes.hotels} className="hidden h-9 items-center gap-2 rounded-[8px] border border-[#e4e4e7] px-3 text-[11px] font-semibold text-[#52525b] hover:bg-[#fafafa] md:flex">
              <Search size={14} /> {t("nav.searchHotels")}
            </Link>
            <Link to={routes.notifications} aria-label={t("nav.notifications")} className="relative flex h-9 w-9 items-center justify-center rounded-full text-[#52525b] hover:bg-[#f4f4f5]">
              <Bell size={16} />
              {unreadNotifications.error ? (
                <span title="Unread notification count unavailable" className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-[#dc2626] px-1 text-[9px] font-bold text-white">!</span>
              ) : unreadNotifications.data > 0 && (
                <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-[#c84b09] px-1 text-[9px] font-bold text-white">
                  {unreadNotifications.data > 99 ? "99+" : unreadNotifications.data}
                </span>
              )}
            </Link>
            <button type="button" className="flex h-9 items-center gap-2 rounded-[8px] px-1 text-[11px] font-semibold text-[#18181b]">
              <img src="/images/login-lobby.png" alt="" className="h-8 w-8 rounded-full object-cover" />
              <span className="hidden max-w-24 truncate sm:block">{user?.name || "Alex Wanos"}</span>
              <ChevronDown size={13} className="hidden sm:block" />
            </button>
          </div>
          {menuOpen && (
            <nav className="absolute inset-x-0 top-full flex flex-col gap-1 border-b border-[#e4e4e7] bg-white p-4 shadow-lg lg:hidden" aria-label="Mobile authenticated navigation">
              {authenticatedLinks}
              <button type="button" onClick={handleLogout} className="mt-2 flex items-center gap-2 rounded-lg px-3 py-3 text-[14px] font-semibold text-[#52525b]"><LogOut size={16} /> {t("nav.signOut")}</button>
            </nav>
          )}
        </header>
        <aside className={`fixed bottom-0 left-0 top-[64px] z-30 hidden flex-col border-r border-[#e4e4e7] bg-white transition-[width] duration-200 lg:flex ${sidebarCollapsed ? "w-[72px]" : "w-60"}`}>
        <nav className="mt-3 flex-1 space-y-1 px-3" aria-label="Authenticated navigation">
          <Link to={routes.dashboard} onClick={closeMenu} title={t("nav.dashboard")} aria-current={location.pathname === routes.dashboard ? "page" : undefined} className={`${sidebarLinkClass(routes.dashboard)} ${sidebarCollapsed ? "justify-center px-0" : ""}`}>
            <LayoutDashboard size={15} /> {!sidebarCollapsed && t("nav.dashboard")}
          </Link>
          {isCustomer && (
            <>
              <Link to={routes.myBookings} onClick={closeMenu} title={t("nav.bookings")} aria-current={location.pathname === routes.myBookings ? "page" : undefined} className={`${sidebarLinkClass(routes.myBookings)} ${sidebarCollapsed ? "justify-center px-0" : ""}`}>
                <BriefcaseBusiness size={15} /> {!sidebarCollapsed && t("nav.bookings")}
              </Link>
              <Link to={routes.myFavorites} onClick={closeMenu} title={t("nav.favorites")} aria-current={location.pathname === routes.myFavorites ? "page" : undefined} className={`${sidebarLinkClass(routes.myFavorites)} ${sidebarCollapsed ? "justify-center px-0" : ""}`}>
                <Heart size={15} /> {!sidebarCollapsed && t("nav.favorites")}
              </Link>
            </>
          )}
          {(isAdmin || isHotelManager) && (
            <Link to={routes.myHotels} onClick={closeMenu} title={t("nav.hotels")} aria-current={location.pathname === routes.myHotels ? "page" : undefined} className={`${sidebarLinkClass(routes.myHotels)} ${sidebarCollapsed ? "justify-center px-0" : ""}`}>
              <BriefcaseBusiness size={15} /> {!sidebarCollapsed && t("nav.hotels")}
            </Link>
          )}
          <Link to={routes.notifications} onClick={closeMenu} title={t("nav.notifications")} aria-current={location.pathname === routes.notifications ? "page" : undefined} className={`${sidebarLinkClass(routes.notifications)} ${sidebarCollapsed ? "justify-center px-0" : ""}`}>
            <Bell size={15} />
            {!sidebarCollapsed && <>{t("nav.notifications")} {unreadNotifications.error ? (
              <span title="Unread count unavailable" className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-[#dc2626] px-1 text-[10px] text-white">!</span>
            ) : unreadNotifications.data > 0 && (
              <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-[#c84b09] px-1 text-[10px] text-white">{unreadNotifications.data > 99 ? "99+" : unreadNotifications.data}</span>
            )}</>}
          </Link>
          <Link to={routes.profile} onClick={closeMenu} title={t("nav.profile")} aria-current={location.pathname === routes.profile ? "page" : undefined} className={`${sidebarLinkClass(routes.profile)} ${sidebarCollapsed ? "justify-center px-0" : ""}`}>
            <UserRound size={15} /> {!sidebarCollapsed && t("nav.profile")}
          </Link>
          <Link to={routes.accountSettings} onClick={closeMenu} title={t("nav.settings")} aria-current={location.pathname === routes.accountSettings ? "page" : undefined} className={`${sidebarLinkClass(routes.accountSettings)} ${sidebarCollapsed ? "justify-center px-0" : ""}`}>
            <Settings size={15} /> {!sidebarCollapsed && t("nav.settings")}
          </Link>
          <a href="mailto:support@rezerv.travel" title={t("nav.support")} className={`flex h-10 items-center gap-3 rounded-lg px-3 text-[12px] font-semibold text-[#52525b] hover:bg-[#f4f4f5] ${sidebarCollapsed ? "justify-center px-0" : ""}`}>
            <CircleHelp size={15} /> {!sidebarCollapsed && t("nav.support")}
          </a>
        </nav>
        <div className="border-t border-[#f4f4f5] p-3">
          {logoutError && <ErrorMessage message={logoutError} className="mb-2 text-[11px] text-red-600" />}
          <button type="button" aria-label={t("nav.signOut")} title={t("nav.signOut")} onClick={handleLogout} className={`flex h-10 w-full items-center gap-3 rounded-lg px-3 text-[12px] font-semibold text-[#52525b] hover:bg-red-50 hover:text-red-700 ${sidebarCollapsed ? "justify-center px-0" : ""}`}>
            <LogOut size={15} /> {!sidebarCollapsed && t("nav.signOut")}
          </button>
        </div>
        </aside>
      </>
    );
  }

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-[#e4e4e7] bg-white">
      <div className="relative mx-auto flex h-full w-full items-center justify-between px-4">
        {/* Logo */}
        <NavbarBrand onNavigate={closeMenu} />

        {/* Desktop Navigation - Centered */}
        {!isLoading && (
          <nav className="hidden items-center gap-6 md:flex">
            {isAuthenticated ? authenticatedLinks : publicLinks}
          </nav>
        )}

        {/* Desktop Actions */}
        <div className="hidden shrink-0 items-center gap-3 md:flex">
          <NavbarActions
            isLoading={isLoading}
            isAuthenticated={isAuthenticated}
            onLogout={handleLogout}
          />
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen(!menuOpen)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#52525b] transition hover:bg-[#f4f4f5] md:hidden"
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>

        {/* Mobile Navigation */}
        {menuOpen && (
          <nav
            id="mobile-navigation"
            aria-label="Mobile navigation"
            className="absolute inset-x-0 top-full flex flex-col gap-1 border-b border-[#e4e4e7] bg-white p-5 shadow-lg md:hidden"
          >
            {isLoading ? (
              <NavbarActions
                isLoading
                isAuthenticated={false}
                onLogout={handleLogout}
                mobile
              />
            ) : (
              <>
                <div className="flex flex-col">
                  {isAuthenticated ? authenticatedLinks : publicLinks}
                </div>
                <NavbarActions
                  isLoading={false}
                  isAuthenticated={isAuthenticated}
                  onLogout={handleLogout}
                  mobile
                  onNavigate={closeMenu}
                />
              </>
            )}
          </nav>
        )}
      </div>

      {logoutError && (
        <div className="absolute right-6 top-full z-50 mt-2">
          <ErrorMessage
            message={logoutError}
            className="text-sm text-red-600"
          />
        </div>
      )}
    </header>
  );
}
