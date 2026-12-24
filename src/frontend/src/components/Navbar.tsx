import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { ChevronDown, LogOut, Menu, X } from "lucide-react";
import ErrorMessage from "./ErrorMessage";
import { useAuth } from "../features/auth/hooks/useAuth";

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
      navigate("/login");
    } catch (error) {
      setLogoutError(
        error instanceof Error ? error.message : "Unable to log out.",
      );
    }
  }

  const publicLinks = (
    <>
      <Link to="/" onClick={closeMenu} className={linkClass("/")}>
        Home
      </Link>
      <Link to="/hotels" onClick={closeMenu} className={linkClass("/hotels")}>
        Explore Hotels
      </Link>
      <a
        href="#why-rezerv"
        onClick={closeMenu}
        className="whitespace-nowrap py-5 text-[14px] font-semibold text-[#52525b] transition-colors hover:text-[#18181b]"
      >
        About Us
      </a>
      <a
        href="#footer"
        onClick={closeMenu}
        className="whitespace-nowrap py-5 text-[14px] font-semibold text-[#52525b] transition-colors hover:text-[#18181b]"
      >
        Contact
      </a>
      <a
        href="#faq"
        onClick={closeMenu}
        className="whitespace-nowrap py-5 text-[14px] font-semibold text-[#52525b] transition-colors hover:text-[#18181b]"
      >
        FAQ
      </a>
    </>
  );

  const authenticatedLinks = (
    <>
      <Link
        to="/dashboard"
        onClick={closeMenu}
        className={linkClass("/dashboard")}
      >
        Dashboard
      </Link>

      {isCustomer && (
        <>
          <Link
            to="/my-bookings"
            onClick={closeMenu}
            className={linkClass("/my-bookings")}
          >
            My Bookings
          </Link>
          <Link
            to="/my-favorites"
            onClick={closeMenu}
            className={linkClass("/my-favorites")}
          >
            My Favorites
          </Link>
        </>
      )}

      {(isAdmin || isHotelManager) && (
        <Link
          to="/my-hotels"
          onClick={closeMenu}
          className={linkClass("/my-hotels")}
        >
          My Hotels
        </Link>
      )}
    </>
  );

  const localeControls = (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        className="inline-flex h-7 items-center gap-1 rounded-[9px] border border-[#e4e4e7] bg-white px-2 text-[12px] font-medium text-[#18181b] transition hover:bg-[#fafafa]"
      >
        EN
        <ChevronDown size={12} />
      </button>
    </div>
  );

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-[#e4e4e7] bg-white">
      <div className="relative mx-auto flex h-full w-full items-center justify-between px-6">
        {/* Logo */}
        <Link
          to="/"
          onClick={closeMenu}
          className="flex shrink-0 items-center gap-2"
        >
          <img
            src="/images/icon.png"
            alt="Rezerv"
            className="h-8 w-8 object-contain"
          />
          <span className="text-[20px] font-semibold tracking-[-0.5px] text-[#f97316]">
            Rezerv
          </span>
        </Link>

        {/* Desktop Navigation - Centered */}
        {!isLoading && (
          <nav className="hidden items-center gap-6 lg:flex">
            {isAuthenticated ? authenticatedLinks : publicLinks}
          </nav>
        )}

        {/* Desktop Actions */}
        <div className="hidden shrink-0 items-center gap-3 lg:flex">
          {isLoading ? (
            <span className="text-sm text-slate-500">Loading...</span>
          ) : isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-9 items-center gap-2 rounded-[10px] px-3 text-[14px] font-semibold text-[#52525b] transition hover:bg-[#f4f4f5]"
              >
                <LogOut size={16} />
                Logout
              </button>
            </>
          ) : (
            <>
              {/* {localeControls} */}

              <Link
                to="/login"
                className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[#e4e4e7] bg-white px-4 text-[14px] font-semibold text-[#18181b] transition hover:bg-[#fafafa]"
              >
                Login
              </Link>

              <Link
                to="/register"
                className="inline-flex h-9 items-center justify-center rounded-[10px] bg-[#c84b09] px-4 text-[14px] font-semibold text-white transition hover:bg-[#9f3b07]"
              >
                Register
              </Link>
            </>
          )}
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
              <span className="py-3 text-sm text-slate-500">
                Checking session...
              </span>
            ) : (
              <>
                <div className="flex flex-col">
                  {isAuthenticated ? authenticatedLinks : publicLinks}
                </div>

                {!isAuthenticated ? (
                  <>
                    {/* <div className="flex gap-2 border-t border-[#e4e4e7] py-4">
                      {localeControls}
                    </div> */}

                    <Link
                      to="/login"
                      onClick={closeMenu}
                      className="rounded-[10px] border border-[#e4e4e7] px-4 py-2.5 text-center text-sm font-semibold text-[#18181b]"
                    >
                      Login
                    </Link>

                    <Link
                      to="/register"
                      onClick={closeMenu}
                      className="rounded-[10px] bg-[#c84b09] px-4 py-2.5 text-center text-sm font-semibold text-white"
                    >
                      Register
                    </Link>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold text-[#52525b] hover:bg-[#f4f4f5]"
                  >
                    <LogOut size={16} />
                    Logout
                  </button>
                )}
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
