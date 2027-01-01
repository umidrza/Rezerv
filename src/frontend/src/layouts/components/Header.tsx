import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import "../../shared/i18n";
import { Menu, X } from "lucide-react";
import ErrorMessage from "../../shared/components/ErrorMessage";
import { getErrorMessage } from "../../shared/lib/getErrorMessage";
import { useAuth } from "../../features/auth";
import NavbarBrand from "./navigation/NavbarBrand";
import NavbarActions from "./navigation/NavbarActions";
import AuthenticatedHeaderActions from "./navigation/AuthenticatedHeaderActions";
import PortalSidebar from "./navigation/PortalSidebar";
import ThemeToggle from "./navigation/ThemeToggle";
import { useUnreadNotificationCount } from "../hooks/useUnreadNotificationCount";
import {
  authActionLinks,
  authenticatedNavigationLinks,
  matchesNavigationPath,
  publicNavigationLinks,
  type NavigationRole,
} from "../navigation";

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
  const mobileMenuToggleRef = useRef<HTMLButtonElement>(null);

  const [logoutError, setLogoutError] = useState("");
  const [openMenuLocationKey, setOpenMenuLocationKey] = useState<string | null>(
    null,
  );
  const menuOpen = openMenuLocationKey === location.key;

  const unreadNotifications = useUnreadNotificationCount(isAuthenticated);

  const hasNavigationRole = (role: NavigationRole) =>
    role === "Customer"
      ? isCustomer
      : role === "Admin"
        ? isAdmin
        : isHotelManager;

  const visibleAuthenticatedLinks = authenticatedNavigationLinks.filter(
    (link) => !link.roles || link.roles.some(hasNavigationRole),
  );

  const activeSidebarLink = visibleAuthenticatedLinks.find(
    (link) =>
      link.placements.includes("sidebar") &&
      matchesNavigationPath(link, location.pathname),
  );

  const isSidebarPage =
    isAuthenticated && !isLoading && activeSidebarLink !== undefined;

  const closeMenu = () => setOpenMenuLocationKey(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu();
        mobileMenuToggleRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  async function handleLogout() {
    setLogoutError("");

    try {
      await logout();
      closeMenu();
      navigate(authActionLinks.login.to);
    } catch (error) {
      setLogoutError(getErrorMessage(error, "Unable to log out."));
    }
  }

  const linkClass = (path: string) =>
    `relative whitespace-nowrap px-1 py-5 text-sm font-semibold transition-colors ${
      location.pathname === path
        ? "text-brand-accent-text after:absolute after:bottom-3 after:left-0 after:h-[2px] after:w-full after:bg-brand-primary"
        : "text-muted-foreground hover:text-foreground"
    }`;

  const publicLinks = publicNavigationLinks.map((link) => (
    <Link
      key={link.to}
      to={link.to}
      onClick={closeMenu}
      aria-current={location.pathname === link.to ? "page" : undefined}
      className={linkClass(link.to)}
    >
      {link.translationKey ? t(link.translationKey) : link.label}
    </Link>
  ));

  const authenticatedLinks = visibleAuthenticatedLinks
    .filter((link) => link.placements.includes("header"))
    .map((link) => {
      if (!("to" in link)) return null;

      return (
        <Link
          key={link.to}
          to={link.to}
          onClick={closeMenu}
          aria-current={
            matchesNavigationPath(link, location.pathname) ? "page" : undefined
          }
          className={linkClass(link.to)}
        >
          {link.translationKey ? t(link.translationKey) : link.label}
        </Link>
      );
    });

  const mobileLinks = isAuthenticated
    ? visibleAuthenticatedLinks
        .filter(
          (link) =>
            link.placements.includes("header") ||
            (isSidebarPage && link.placements.includes("sidebar")),
        )
        .map((link) => {
          const label = link.translationKey
            ? t(link.translationKey)
            : link.label;

          const className =
            "block w-full rounded-lg px-4 py-3 text-sm font-semibold text-muted-foreground hover:bg-surface-hover";

          return "to" in link ? (
            <Link
              key={link.to}
              to={link.to}
              onClick={closeMenu}
              aria-current={
                matchesNavigationPath(link, location.pathname)
                  ? "page"
                  : undefined
              }
              className={className}
            >
              {label}
            </Link>
          ) : (
            <a
              key={link.href}
              href={link.href}
              onClick={closeMenu}
              className={className}
            >
              {label}
            </a>
          );
        })
    : publicLinks;

  const sidebarLinks = visibleAuthenticatedLinks.filter((link) =>
    link.placements.includes("sidebar"),
  );

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-border bg-card">
        <div
          className={`relative mx-auto flex h-16 w-full items-center px-4 sm:px-6 ${
            isSidebarPage ? "lg:px-4" : ""
          }`}
        >
          {/* LEFT: Mobile navigation / desktop sidebar toggle */}
          <div className="flex shrink-0 items-center gap-2">
            {isSidebarPage && (
              <button
                type="button"
                aria-label={
                  sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
                }
                aria-expanded={!sidebarCollapsed}
                onClick={onToggleSidebar}
                className="hidden h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-surface-hover lg:flex"
              >
                <Menu size={20} />
              </button>
            )}

            <button
              type="button"
              ref={mobileMenuToggleRef}
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              onClick={() =>
                setOpenMenuLocationKey((currentKey) =>
                  currentKey === location.key ? null : location.key,
                )
              }
              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-surface-hover lg:hidden"
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>

            {menuOpen && (
              <>
                <button
                  type="button"
                  aria-hidden="true"
                  tabIndex={-1}
                  onClick={() => {
                    closeMenu();
                    mobileMenuToggleRef.current?.focus();
                  }}
                  className="fixed inset-x-0 bottom-0 top-16 z-40 bg-transparent lg:hidden"
                />

                <nav
                  id="mobile-navigation"
                  aria-label="Mobile navigation"
                  className="absolute left-0 right-0 top-full z-50 flex max-h-[calc(100dvh-4rem)] flex-col gap-1 overflow-y-auto border-b border-border bg-card p-4 shadow-lg lg:hidden"
                >
                  {isLoading ? (
                    <NavbarActions
                      isLoading
                      mobile
                    />
                  ) : (
                    <>
                      {mobileLinks}

                      {!isAuthenticated && (
                        <NavbarActions
                          isLoading={false}
                          mobile
                          onNavigate={closeMenu}
                        />
                      )}
                    </>
                  )}
                </nav>
              </>
            )}

            <NavbarBrand onNavigate={closeMenu} />
          </div>

          {/* CENTER: Desktop navigation */}
          {!isSidebarPage && !isLoading && (
            <nav
              aria-label="Main navigation"
              className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-6 lg:flex"
            >
              {isAuthenticated ? authenticatedLinks : publicLinks}
            </nav>
          )}

          {/* PORTAL: Current section */}
          {isSidebarPage && (
            <div className="ml-5 hidden min-w-0 items-center gap-3 border-l border-border pl-5 text-xs text-muted-foreground sm:flex">
              {isHotelManager ? (
                <>
                  <span className="rounded-full bg-brand-subtle px-3 py-1 font-semibold text-brand-accent-text">
                    Manager
                  </span>
                  <span>Overview</span>
                </>
              ) : (
                <span>
                  {isAdmin ? "Administrator Portal" : "Customer Portal"}
                </span>
              )}

              <span>/</span>

              <span className="truncate font-semibold text-foreground">
                {activeSidebarLink?.translationKey
                  ? t(activeSidebarLink.translationKey)
                  : (activeSidebarLink?.label ?? "Rezerv")}
              </span>
            </div>
          )}

          {/* RIGHT: Responsive actions */}
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <div
              className={`items-center ${
                isAuthenticated && !isLoading
                  ? "flex min-w-0"
                  : "hidden shrink-0 gap-3 lg:flex"
              }`}
            >
              {isAuthenticated && !isLoading ? (
                <AuthenticatedHeaderActions
                  userName={user?.name}
                  unreadCount={unreadNotifications.data}
                  unreadCountError={Boolean(unreadNotifications.error)}
                  showSignOut
                  onLogout={handleLogout}
                />
              ) : (
                <NavbarActions
                  isLoading={isLoading}
                />
              )}
            </div>
          </div>
        </div>

        {/* LOGOUT ERROR */}
        {logoutError && (
          <div className="absolute right-4 top-full z-[60] mt-2 sm:right-6">
            <ErrorMessage
              message={logoutError}
              className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-destructive shadow-lg"
            />
          </div>
        )}
      </header>

      {/* DESKTOP PORTAL SIDEBAR */}
      {isSidebarPage && (
        <PortalSidebar
          collapsed={sidebarCollapsed}
          links={sidebarLinks}
          unreadCount={unreadNotifications.data}
          unreadCountError={Boolean(unreadNotifications.error)}
          onNavigate={closeMenu}
        />
      )}
    </>
  );
}
