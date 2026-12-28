import { Fragment, useState, useEffect, useCallback } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import "../../shared/i18n";
import { LogOut, Menu, X } from "lucide-react";
import ErrorMessage from "../../shared/components/ErrorMessage";
import { useAuth } from "../../features/auth";
import NavbarBrand from "./navigation/NavbarBrand";
import NavbarActions from "./navigation/NavbarActions";
import AuthenticatedHeaderActions from "./navigation/AuthenticatedHeaderActions";
import {
  authActionLinks,
  authenticatedNavigationLinks,
  notificationsNavigationLink,
  publicNavigationLinks,
  type NavigationRole,
} from "../navigation";
import { getUnreadNotificationCount } from "../../features/notifications/api/notificationService";
import { useAsyncData } from "../../shared/hooks/useAsyncData";
import { routes } from "../../shared/routing/routes";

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

  const hasNavigationRole = (role: NavigationRole) =>
    role === "Customer"
      ? isCustomer
      : role === "Admin"
        ? isAdmin
        : isHotelManager;

  const visibleAuthenticatedLinks = authenticatedNavigationLinks.filter(
    (link) => !link.roles || link.roles.some((role) => hasNavigationRole(role)),
  );
  const isSidebarLinkActive = (path: string) =>
    location.pathname === path ||
    (path === routes.reservations &&
      (/^\/hotels\/[^/]+\/bookings$/.test(location.pathname) ||
        /^\/bookings\/[^/]+$/.test(location.pathname))) ||
    (path === routes.roomAvailability &&
      /^\/room-types\/[^/]+\/availability$/.test(location.pathname)) ||
    (path === routes.roomTypes &&
      location.pathname.startsWith(`${routes.roomTypes}/`) &&
      location.pathname !== routes.newRoomType &&
      !/^\/room-types\/[^/]+\/availability$/.test(location.pathname));
  const activeSidebarLink = visibleAuthenticatedLinks.find(
    (link) =>
      "to" in link &&
      link.placements.includes("sidebar") &&
      isSidebarLinkActive(link.to),
  );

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
      navigate(authActionLinks.login.to);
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
          aria-current={location.pathname === link.to ? "page" : undefined}
          className={linkClass(link.to)}
        >
          {link.translationKey ? t(link.translationKey) : link.label}
        </Link>
      ))}
    </>
  );

  const authenticatedLinks = (
    <>
      {visibleAuthenticatedLinks
        .filter((link) => link.placements.includes("header"))
        .map((link) => {
          if (!("to" in link)) return null;

          return (
            <Link
              key={link.to}
              to={link.to}
              onClick={closeMenu}
              aria-current={location.pathname === link.to ? "page" : undefined}
              className={linkClass(link.to)}
            >
              {link.translationKey ? t(link.translationKey) : link.label}
            </Link>
          );
        })}
    </>
  );

  if (isAuthenticated && !isLoading) {
    const isSidebarPage = activeSidebarLink !== undefined;

    if (!isSidebarPage) {
      return (
        <header className="sticky top-0 z-40 h-16 border-b border-[#e4e4e7] bg-white">
          <div className="mx-auto grid h-full w-full grid-cols-[1fr_auto_1fr] items-center px-6">
            <NavbarBrand onNavigate={closeMenu} />
            <nav className="hidden items-center gap-6 lg:flex">
              {authenticatedLinks}
            </nav>
            <div className="ml-auto flex items-center gap-2">
              <AuthenticatedHeaderActions
                userName={user?.name}
                unreadCount={unreadNotifications.data}
                unreadCountError={Boolean(unreadNotifications.error)}
                showSignOut
                onLogout={handleLogout}
              />
              <button
                type="button"
                aria-label={menuOpen ? "Close navigation" : "Open navigation"}
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#52525b] hover:bg-[#f4f4f5] lg:hidden"
              >
                {menuOpen ? <X size={21} /> : <Menu size={21} />}
              </button>
            </div>
            {menuOpen && (
              <nav
                className="absolute inset-x-0 top-full flex flex-col gap-1 border-b border-[#e4e4e7] bg-white p-5 shadow-lg lg:hidden"
                aria-label="Mobile navigation"
              >
                {authenticatedLinks}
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
        isSidebarLinkActive(path)
          ? "bg-[#fff7ed] text-[#c84b09]"
          : "text-[#52525b] hover:bg-[#f4f4f5] hover:text-[#18181b]"
      }`;
    const sidebarLinks = visibleAuthenticatedLinks.filter((link) =>
      link.placements.includes("sidebar"),
    );

    return (
      <>
        <header className="sticky top-0 z-40 flex h-[64px] items-center border-b border-[#e4e4e7] bg-white px-4">
          <button
            type="button"
            aria-label={
              sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
            }
            onClick={handleMenuToggle}
            className="mr-3 flex h-9 w-9 items-center justify-center rounded-lg text-[#52525b] hover:bg-[#f4f4f5}"
          >
            <Menu size={19} />
          </button>
          <NavbarBrand onNavigate={closeMenu} />
          <div className="ml-5 hidden items-center border-l border-[#e4e4e7] pl-5 text-[11px] text-[#71717a] sm:flex">
            {isHotelManager ? (
              <>
                <span className="rounded-full bg-[#fff7ed] px-3 py-1 font-semibold text-[#783200]">
                  Manager
                </span>
                <span className="mx-3 text-[#a1a1aa]">Overview</span>
              </>
            ) : (
              <>
                <span>
                  {isAdmin ? "Administrator Portal" : "Customer Portal"}
                </span>
                <span className="mx-2 text-[#a1a1aa]">/</span>
              </>
            )}
            {isHotelManager && (
              <span className="mx-2 text-[#a1a1aa]">/</span>
            )}
            <span className="font-semibold text-[#18181b]">
              {activeSidebarLink
                ? activeSidebarLink.translationKey
                  ? t(activeSidebarLink.translationKey)
                  : activeSidebarLink.label
                : "Rezerv"}
            </span>
          </div>
          <div className="ml-auto">
            <AuthenticatedHeaderActions
              userName={user?.name}
              unreadCount={unreadNotifications.data}
              unreadCountError={Boolean(unreadNotifications.error)}
              onLogout={handleLogout}
            />
          </div>
          {menuOpen && (
            <nav
              className="absolute inset-x-0 top-full flex flex-col gap-1 border-b border-[#e4e4e7] bg-white p-4 shadow-lg lg:hidden"
              aria-label="Mobile authenticated navigation"
            >
              {authenticatedLinks}
              <button
                type="button"
                onClick={handleLogout}
                className="mt-2 flex items-center gap-2 rounded-lg px-3 py-3 text-[14px] font-semibold text-[#52525b]"
              >
                <LogOut size={16} /> {t("nav.signOut")}
              </button>
            </nav>
          )}
        </header>
        <aside
          className={`fixed bottom-0 left-0 top-[64px] z-30 hidden flex-col border-r border-[#e4e4e7] bg-white transition-[width] duration-200 lg:flex ${sidebarCollapsed ? "w-[72px]" : "w-60"}`}
        >
          <nav
            className="scrollbar-hidden mt-3 min-h-0 flex flex-1 flex-col gap-y-1 overflow-y-auto px-3"
            aria-label="Authenticated navigation"
          >
              {sidebarLinks.map((link, index) => {
                const Icon = link.icon;
                const label = link.translationKey
                  ? t(link.translationKey)
                  : link.label;
                const isActive = "to" in link && location.pathname === link.to;
                const isNotifications =
                  "to" in link && link.to === notificationsNavigationLink.to;
                const className = `${sidebarLinkClass(
                  "to" in link ? link.to : "",
                )} ${sidebarCollapsed ? "justify-center px-0" : ""}`;
                const previousSection = sidebarLinks[index - 1]?.sidebarSection;
                const showSectionHeading =
                  !sidebarCollapsed &&
                  link.sidebarSection &&
                  link.sidebarSection !== previousSection;
                const linkContents = (
                  <>
                    <Icon size={15} />
                    {!sidebarCollapsed && (
                      <>
                        {label}
                        {isNotifications && unreadNotifications.error ? (
                          <span
                            title="Unread count unavailable"
                            className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-[#dc2626] px-1 text-[10px] text-white"
                          >
                            !
                          </span>
                        ) : isNotifications && unreadNotifications.data > 0 ? (
                          <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-[#c84b09] px-1 text-[10px] text-white">
                            {unreadNotifications.data > 99
                              ? "99+"
                              : unreadNotifications.data}
                          </span>
                        ) : null}
                      </>
                    )}
                  </>
                );

                const navigationLink = "to" in link ? (
                  <Link
                    to={link.to}
                    onClick={closeMenu}
                    title={label}
                    aria-current={isActive ? "page" : undefined}
                    className={className}
                  >
                    {linkContents}
                  </Link>
                ) : (
                  <a href={link.href} title={label} className={className}>
                    {linkContents}
                  </a>
                );

                return (
                  <Fragment key={"to" in link ? link.to : link.href}>
                    {showSectionHeading && (
                      <p className="px-3 pb-1 pt-4 text-[10px] font-bold uppercase tracking-[0.08em] text-[#71717a]">
                        {link.sidebarSection}
                      </p>
                    )}
                    {navigationLink}
                  </Fragment>
                );
              })}
            <div className="mt-auto border-t border-[#f4f4f5] p-3">
              {logoutError && (
                <ErrorMessage
                  message={logoutError}
                  className="mb-2 text-[11px] text-red-600"
                />
              )}
              <button
                type="button"
                aria-label={t("nav.signOut")}
                title={t("nav.signOut")}
                onClick={handleLogout}
                className={`flex h-10 w-full items-center gap-3 rounded-lg px-3 text-[12px] font-semibold text-[#52525b] hover:bg-red-50 hover:text-red-700 ${sidebarCollapsed ? "justify-center px-0" : ""}`}
              >
                <LogOut size={15} /> {!sidebarCollapsed && t("nav.signOut")}
              </button>
            </div>
          </nav>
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
