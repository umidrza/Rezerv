import { useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, LogOut, Search } from "lucide-react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";

import {
  authenticatedNavigationLinks,
  notificationsNavigationLink,
  searchStaysActionLink,
} from "../../navigation";

interface AuthenticatedHeaderActionsProps {
  userName?: string;
  unreadCount: number;
  unreadCountError: boolean;
  showSignOut?: boolean;
  onLogout: () => void;
}

export default function AuthenticatedHeaderActions({
  userName,
  unreadCount,
  unreadCountError,
  showSignOut = false,
  onLogout,
}: AuthenticatedHeaderActionsProps) {
  const { t } = useTranslation();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const displayName = userName?.trim() || "Account";
  const accountMenuLinks = authenticatedNavigationLinks.filter((link) =>
    link.placements.includes("account-menu"),
  );

  useEffect(() => {
    if (!accountMenuOpen) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !accountMenuRef.current?.contains(event.target)
      ) {
        setAccountMenuOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAccountMenuOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [accountMenuOpen]);

  return (
    <div className="flex items-center gap-2">
      <Link
        to={searchStaysActionLink.to}
        className="hidden h-9 items-center gap-2 rounded-[8px] border border-border px-3 text-[11px] font-semibold text-muted-foreground hover:bg-surface-hover md:flex"
      >
        <Search size={14} />{" "}
        {searchStaysActionLink.label}
      </Link>
      <Link
        to={notificationsNavigationLink.to}
        aria-label={t(
          notificationsNavigationLink.translationKey ??
            notificationsNavigationLink.label,
        )}
        className="relative flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-surface-hover"
      >
        <Bell size={16} />
        {unreadCountError ? (
          <span
            title="Unread notification count unavailable"
            className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-card bg-[#dc2626] px-1 text-[9px] font-bold text-white"
          >
            !
          </span>
        ) : (
          unreadCount > 0 && (
            <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-card bg-brand-primary px-1 text-[9px] font-bold text-brand-primary-foreground">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )
        )}
      </Link>
      <div ref={accountMenuRef} className="relative">
        <button
          ref={triggerRef}
          type="button"
          aria-label={`Account menu for ${displayName}`}
          aria-expanded={accountMenuOpen}
          aria-controls="authenticated-account-menu"
          onClick={() => setAccountMenuOpen((open) => !open)}
          className="flex h-9 items-center gap-2 rounded-[8px] px-1 text-[11px] font-semibold text-foreground hover:bg-surface-hover"
        >
          <img
            src="/images/login-lobby.png"
            alt=""
            className="h-8 w-8 rounded-full object-cover"
          />
          <span className="hidden max-w-36 truncate sm:block">{displayName}</span>
          <ChevronDown
            size={13}
            className={`hidden transition-transform sm:block ${
              accountMenuOpen ? "rotate-180" : ""
            }`}
          />
        </button>
        {accountMenuOpen && (
          <nav
            id="authenticated-account-menu"
            aria-label="Account menu"
            className="absolute right-0 top-full z-50 mt-2 flex min-w-48 flex-col rounded-[10px] border border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
          >
            {accountMenuLinks.map((link) =>
              "to" in link ? (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setAccountMenuOpen(false)}
                  className="rounded-md px-3 py-2 text-left text-[12px] font-medium text-muted-foreground hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-brand-primary"
                >
                  {link.translationKey ? t(link.translationKey) : link.label}
                </Link>
              ) : null,
            )}
            {showSignOut && (
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false);
                  onLogout();
                }}
                className="flex items-center gap-2 rounded-md px-3 py-2 text-left text-[12px] font-medium text-muted-foreground hover:bg-surface-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-brand-primary"
              >
                <LogOut size={14} />
                {t("nav.signOut")}
              </button>
            )}
          </nav>
        )}
      </div>
    </div>
  );
}
