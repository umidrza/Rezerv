
import { Link } from "react-router";

export default function Footer() {
  const headingClass = "text-[14px] font-semibold text-[#18181b]";

  const linkClass =
    "text-[14px] font-medium leading-6 text-[#71717a] transition-colors hover:text-[#18181b]";

  return (
    <footer id="footer" className="mt-12 border-t border-[#e4e4e7] bg-white">
      <div className="mx-auto grid max-w-[1280px] gap-10 px-6 py-12 sm:grid-cols-2 lg:grid-cols-[1fr_0.75fr_0.75fr_0.85fr] lg:gap-12">

        {/* Brand */}
        <div className="max-w-[310px]">
          <Link
            to="/"
            className="inline-flex items-center gap-2"
            aria-label="Rezerv home"
          >
            <img
              src="/images/icon.png"
              alt=""
              className="h-8 w-8 object-contain"
            />
            <span className="text-[20px] font-semibold tracking-[-0.5px] text-[#f97316]">
              Rezerv
            </span>
          </Link>

          <p className="mt-2 text-[14px] font-medium leading-6 text-[#71717a]">
            Curated hotels, transparent pricing, and effortless stays worldwide.
          </p>
        </div>

        {/* Explore */}
        <div>
          <h2 className={headingClass}>Explore</h2>
          <nav className="mt-4 flex flex-col gap-2" aria-label="Explore">
            <Link to="/hotels" className={linkClass}>
              All Hotels
            </Link>
            <a href="#why-rezerv" className={linkClass}>
              About Us
            </a>
            <a href="#faq" className={linkClass}>
              FAQ
            </a>
          </nav>
        </div>

        {/* Account */}
        <div>
          <h2 className={headingClass}>Account</h2>
          <nav className="mt-4 flex flex-col gap-2" aria-label="Account">
            <Link to="/login" className={linkClass}>
              Sign In
            </Link>
            <Link to="/dashboard" className={linkClass}>
              Customer Dashboard
            </Link>
            <Link to="/my-bookings" className={linkClass}>
              My Bookings
            </Link>
          </nav>
        </div>

        {/* Contact */}
        <div>
          <h2 className={headingClass}>Contact</h2>
          <div className="mt-4 flex flex-col gap-2">
            <a href="mailto:support@rezerv.travel" className={linkClass}>
              Contact Support
            </a>
            <a href="mailto:support@rezerv.travel" className={linkClass}>
              support@rezerv.travel
            </a>
            <a href="tel:+18005550194" className={linkClass}>
              +1 (800) 555-0194
            </a>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-[#e4e4e7] bg-[#FAFAFA]">
        <div className="mx-auto flex min-h-12 max-w-[1280px] items-center justify-center px-4 text-center">
          <p className="text-[13px] font-medium text-[#a1a1aa]">
            © 2026 Rezerv Hospitality Inc. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
