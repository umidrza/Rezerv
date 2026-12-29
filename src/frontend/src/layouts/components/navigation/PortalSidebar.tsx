import { Fragment } from "react";
import { Link, useLocation } from "react-router";
import { useTranslation } from "react-i18next";

import {
  matchesNavigationPath,
  notificationsNavigationLink,
  type AuthenticatedNavigationLink,
} from "../../navigation";

interface PortalSidebarProps {
  collapsed: boolean;
  links: AuthenticatedNavigationLink[];
  unreadCount: number;
  unreadCountError: boolean;
  onNavigate: () => void;
}

export default function PortalSidebar({
  collapsed,
  links,
  unreadCount,
  unreadCountError,
  onNavigate,
}: PortalSidebarProps) {
  const { t } = useTranslation();
  const location = useLocation();

  const sidebarLinkClass = (link: AuthenticatedNavigationLink) =>
    `flex h-10 items-center gap-3 rounded-lg px-3 text-[12px] font-semibold transition ${
      matchesNavigationPath(link, location.pathname)
        ? "bg-brand-subtle text-brand-primary"
        : "text-muted-foreground hover:bg-surface-hover hover:text-foreground"
    }`;

  return (
    <aside
      className={`fixed bottom-0 left-0 top-[64px] z-30 hidden flex-col overflow-hidden border-r border-border bg-card transition-[width] duration-200 lg:flex ${collapsed ? "w-[72px]" : "w-60"}`}
    >
      <nav
        className="mt-3 flex min-h-0 flex-1 flex-col gap-y-1 overflow-y-auto overscroll-contain px-3 pb-4"
        aria-label="Authenticated navigation"
      >
        {links.map((link, index) => {
          const Icon = link.icon;
          const label = link.translationKey
            ? t(link.translationKey)
            : link.label;
          const isActive = matchesNavigationPath(link, location.pathname);
          const isNotifications =
            "to" in link && link.to === notificationsNavigationLink.to;
          const className = `${sidebarLinkClass(link)} ${
            collapsed ? "justify-center px-0" : ""
          }`;
          const previousSection = links[index - 1]?.sidebarSection;
          const showSectionHeading =
            !collapsed &&
            link.sidebarSection &&
            link.sidebarSection !== previousSection;
          const linkContents = (
            <>
              <Icon size={15} />
              {!collapsed && (
                <>
                  {label}
                  {isNotifications && unreadCountError ? (
                    <span
                      title="Unread count unavailable"
                      className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-[#dc2626] px-1 text-[10px] text-white"
                    >
                      !
                    </span>
                  ) : isNotifications && unreadCount > 0 ? (
                    <span
                      className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-primary px-1 text-[10px] text-brand-primary-foreground"
                    >
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  ) : null}
                </>
              )}
            </>
          );
          const navigationLink = "to" in link ? (
            <Link
              to={link.to}
              onClick={onNavigate}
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
                <p className="px-3 pb-1 pt-4 text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                  {link.sidebarSection}
                </p>
              )}
              {navigationLink}
            </Fragment>
          );
        })}
      </nav>
    </aside>
  );
}
