
import { Link } from "react-router";
import BrandLink from "../../shared/components/layout/BrandLink";
import {
  brandNavigationLink,
  footerNavigationLinks,
  type ExternalNavigationLink,
  type NavigationLink,
} from "../navigation";

interface FooterProps {
  className?: string;
}

export default function Footer({ className = "" }: FooterProps) {
  const headingClass = "text-[14px] font-semibold text-foreground";

  const linkClass =
    "text-[14px] font-medium leading-6 text-muted-foreground transition-colors hover:text-foreground";

  const renderLink = (link: NavigationLink | ExternalNavigationLink) => {
    if ("to" in link) {
      return (
        <Link key={link.to} to={link.to} className={linkClass}>
          {link.label}
        </Link>
      );
    }

    return (
      <a key={link.href} href={link.href} className={linkClass}>
        {link.label}
      </a>
    );
  };

  return (
    <footer id="footer" className={`mt-12 border-t border-border bg-card ${className}`}>
      <div className="mx-auto grid max-w-[1280px] gap-10 px-4 py-12 sm:grid-cols-2 md:grid-cols-[1fr_0.75fr_0.75fr_0.85fr] md:gap-8 lg:gap-12">

        {/* Brand */}
        <div className="max-w-[310px]">
          <BrandLink
            to={brandNavigationLink.to}
            compact
            ariaLabel={brandNavigationLink.label}
            className="inline-flex items-center gap-2"
          />

          <p className="mt-2 text-[14px] font-medium leading-6 text-muted-foreground">
            Curated hotels, transparent pricing, and effortless stays worldwide.
          </p>
        </div>

        {/* Explore */}
        <div>
          <h2 className={headingClass}>Explore</h2>
          <nav className="mt-4 flex flex-col gap-2" aria-label="Explore">
            {footerNavigationLinks.explore.map(renderLink)}
          </nav>
        </div>

        {/* Account */}
        <div>
          <h2 className={headingClass}>Account</h2>
          <nav className="mt-4 flex flex-col gap-2" aria-label="Account">
            {footerNavigationLinks.account.map(renderLink)}
          </nav>
        </div>

        {/* Contact */}
        <div>
          <h2 className={headingClass}>Contact</h2>
          <div className="mt-4 flex flex-col gap-2">
            {footerNavigationLinks.contact.map(renderLink)}
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-border bg-background">
        <div className="mx-auto flex min-h-12 max-w-[1280px] items-center justify-center px-4 text-center">
          <p className="text-[13px] font-medium text-muted-foreground">
            © 2026 Rezerv Hospitality Inc. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
