
import { Link } from "react-router";
import { routes } from "../../shared/routing/routes";
import BrandLink from "../../shared/components/layout/BrandLink";
import { footerExploreLinks } from "../navigation";

interface FooterProps {
  className?: string;
}

export default function Footer({ className = "" }: FooterProps) {
  const headingClass = "text-[14px] font-semibold text-[#18181b]";

  const linkClass =
    "text-[14px] font-medium leading-6 text-[#71717a] transition-colors hover:text-[#18181b]";

  return (
    <footer id="footer" className={`mt-12 border-t border-[#e4e4e7] bg-white ${className}`}>
      <div className="mx-auto grid max-w-[1280px] gap-10 px-4 py-12 sm:grid-cols-2 md:grid-cols-[1fr_0.75fr_0.75fr_0.85fr] md:gap-8 lg:gap-12">

        {/* Brand */}
        <div className="max-w-[310px]">
          <BrandLink compact ariaLabel="Rezerv home" className="inline-flex items-center gap-2" />

          <p className="mt-2 text-[14px] font-medium leading-6 text-[#71717a]">
            Curated hotels, transparent pricing, and effortless stays worldwide.
          </p>
        </div>

        {/* Explore */}
        <div>
          <h2 className={headingClass}>Explore</h2>
          <nav className="mt-4 flex flex-col gap-2" aria-label="Explore">
            {footerExploreLinks.map((link) => (
              <Link key={link.to} to={link.to} className={linkClass}>
                {link.label}
              </Link>
            ))}
            <Link to={routes.about} className={linkClass}>
              About Us
            </Link>
            <Link to={routes.faq} className={linkClass}>
              FAQ
            </Link>
          </nav>
        </div>

        {/* Account */}
        <div>
          <h2 className={headingClass}>Account</h2>
          <nav className="mt-4 flex flex-col gap-2" aria-label="Account">
            <Link to={routes.login} className={linkClass}>
              Sign In
            </Link>
            <Link to={routes.dashboard} className={linkClass}>
              Customer Dashboard
            </Link>
            <Link to={routes.myBookings} className={linkClass}>
              My Bookings
            </Link>
            <Link to={routes.legal} className={linkClass}>
              Privacy &amp; Terms
            </Link>
          </nav>
        </div>

        {/* Contact */}
        <div>
          <h2 className={headingClass}>Contact</h2>
          <div className="mt-4 flex flex-col gap-2">
            <Link to={routes.contact} className={linkClass}>
              Contact Support
            </Link>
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
