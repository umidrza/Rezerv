import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Menu, X } from "lucide-react";
import ErrorMessage from "../../shared/components/ErrorMessage";
import { useAuth } from "../../features/auth";
import { routes } from "../../shared/routing/routes";
import NavbarBrand from "./navigation/NavbarBrand";
import NavbarActions from "./navigation/NavbarActions";
import { publicNavigationLinks, publicAnchorLinks } from "../navigation";

export default function Navbar() {
  const {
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

  useEffect(() => {
    if (!menuOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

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
          {link.label}
        </Link>
      ))}
      {publicAnchorLinks.map((link) => (
        <Link
          key={link.to}
          to={link.to}
          onClick={closeMenu}
          className="whitespace-nowrap py-5 text-[14px] font-semibold text-[#52525b] transition-colors hover:text-[#18181b]"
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
        Dashboard
      </Link>

      {isCustomer && (
        <>
          <Link
            to={routes.myBookings}
            onClick={closeMenu}
            className={linkClass(routes.myBookings)}
          >
            My Bookings
          </Link>
          <Link
            to={routes.myFavorites}
            onClick={closeMenu}
            className={linkClass(routes.myFavorites)}
          >
            My Favorites
          </Link>
        </>
      )}

      {(isAdmin || isHotelManager) && (
        <Link
          to={routes.myHotels}
          onClick={closeMenu}
          className={linkClass(routes.myHotels)}
        >
          My Hotels
        </Link>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-[#e4e4e7] bg-white">
      <div className="relative mx-auto flex h-full w-full items-center justify-between px-6">
        {/* Logo */}
        <NavbarBrand onNavigate={closeMenu} />

        {/* Desktop Navigation - Centered */}
        {!isLoading && (
          <nav className="hidden items-center gap-6 lg:flex">
            {isAuthenticated ? authenticatedLinks : publicLinks}
          </nav>
        )}

        {/* Desktop Actions */}
        <div className="hidden shrink-0 items-center gap-3 lg:flex">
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
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#52525b] transition hover:bg-[#f4f4f5] lg:hidden"
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>

        {/* Mobile Navigation */}
        {menuOpen && (
          <nav
            id="mobile-navigation"
            aria-label="Mobile navigation"
            className="absolute inset-x-0 top-full flex flex-col gap-1 border-b border-[#e4e4e7] bg-white p-5 shadow-lg lg:hidden"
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
