import { useState } from "react";
import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { LogOut, Menu, X } from "lucide-react";
import ErrorMessage from "./ErrorMessage";
import { useAuth } from "../features/auth/hooks/useAuth";

export default function Navbar() {
  const { isAuthenticated, isLoading, isAdmin, isHotelManager, isCustomer, logout } =
    useAuth();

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

  const linkClass = (path: string) => `rounded-lg px-3 py-2 text-sm font-medium transition ${location.pathname === path ? "bg-orange-50 text-orange-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"}`;
  const closeMenu = () => setMenuOpen(false);

  async function handleLogout() {
    setLogoutError("");

    try {
      await logout();
      setMenuOpen(false);
      navigate("/login");
    } catch (error) {
      setLogoutError(
        error instanceof Error ? error.message : "Unable to log out."
      );
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" onClick={() => setMenuOpen(false)} className="flex items-center gap-2">
          <img
            src="/images/icon.png"
            alt="Rezerv"
            className="h-9 w-9 object-contain"
          />

          <span className="text-xl font-bold tracking-tight text-slate-900">Rezerv<span className="text-orange-700">.</span></span>
        </Link>

        <button type="button" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} aria-controls="primary-navigation" onClick={() => setMenuOpen(!menuOpen)} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 md:hidden">
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <nav id="primary-navigation" aria-label="Main navigation" className={`${menuOpen ? "absolute inset-x-0 top-full flex border-b border-slate-200 bg-white p-4 shadow-lg" : "hidden"} flex-col gap-1 md:static md:flex md:flex-row md:items-center md:gap-1 md:border-0 md:bg-transparent md:p-0 md:shadow-none`}>
          {isLoading ? (
            <span role="status" className="text-sm text-slate-500">
              Checking session...
            </span>
          ) : isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                aria-current={location.pathname === "/dashboard" ? "page" : undefined}
                onClick={closeMenu} className={linkClass("/dashboard")}
              >
                Dashboard
              </Link>

              {isCustomer && (
                <>
                  <Link
                    to="/my-bookings"
                    onClick={closeMenu} className={linkClass("/my-bookings")}
                  >
                    My Bookings
                  </Link>

                  <Link
                    to="/my-favorites"
                    onClick={closeMenu} className={linkClass("/my-favorites")}
                  >
                    My Favorites
                  </Link>
                </>
              )}

              {(isAdmin || isHotelManager) && (
                <Link
                  to="/my-hotels"
                  onClick={closeMenu} className={linkClass("/my-hotels")}
                >
                  My Hotels
                </Link>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-950"
              >
                <LogOut size={16} /> Logout
              </button>
              {logoutError && (
                <ErrorMessage
                  message={logoutError}
                  className="text-sm text-red-600"
                />
              )}
            </>
          ) : (
            <>
              <Link
                to="/login"
                onClick={closeMenu} className={linkClass("/login")}
              >
                Login
              </Link>

              <Link
                to="/register"
                onClick={closeMenu} className="mt-1 rounded-lg bg-orange-700 px-4 py-2 text-center text-sm font-semibold text-white transition hover:bg-orange-800 md:ml-1 md:mt-0"
              >
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
