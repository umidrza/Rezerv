import { Link } from "react-router";
import {
  CalendarCheck,
  Clock3,
  Image,
  Shield,
  Tag,
} from "lucide-react";
import { formatCurrency } from "../../../shared/lib/formatCurrency";
import type { NotificationItem } from "../types/notification";

export default function NotificationCard({
  notification,
  processing,
  onMarkRead,
}: {
  notification: NotificationItem;
  processing: boolean;
  onMarkRead: () => void;
}) {
  const Icon =
    notification.category === "Bookings"
      ? notification.badgeText === "Completed"
        ? Image
        : notification.badgeText === "Upcoming Stay"
          ? CalendarCheck
          : Clock3
      : notification.category === "PriceAlerts"
        ? Tag
        : Shield;
  const iconTone =
    notification.category === "Bookings" && notification.badgeText === "Completed"
      ? "bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-200"
      : notification.category === "PriceAlerts"
        ? "bg-brand-subtle text-brand-primary"
        : notification.category === "Security"
          ? "bg-surface-hover text-muted-foreground"
          : "bg-brand-subtle text-brand-primary";
  const actionLabel =
    notification.category === "PriceAlerts"
      ? "View Hotel"
      : notification.badgeText === "Completed"
        ? "View Hotel"
        : notification.badgeText === "Upcoming Stay"
          ? "View Booking"
          : notification.category === "Security"
            ? "Review Security"
            : "Check Status";

  return (
    <article
      className={`rounded-[12px] border bg-card p-3.5 sm:p-4 ${
        notification.isRead
          ? "border-border"
          : "border-brand-primary"
      }`}
    >
      <div className="flex items-start gap-3">
        <span className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${iconTone}`}>
          <Icon size={15} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {!notification.isRead && (
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-primary dark:text-brand-primary-foreground" aria-label="Unread" />
            )}
            <h2 className="text-[14px] font-semibold leading-5 text-foreground">
              {notification.title}
            </h2>
            {notification.badgeText && (
              <span className={`rounded-full px-2 py-1 text-[9px] font-semibold ${
                notification.badgeText === "Completed"
                  ? "bg-surface-hover text-muted-foreground"
                  : notification.badgeText === "Saved Hotel"
                    ? "bg-green-50 dark:bg-green-950 text-green-800 dark:text-green-200"
                    : notification.badgeText === "Pending"
                      ? "bg-brand-subtle text-brand-accent-text"
                      : "bg-brand-subtle text-brand-accent-text"
              }`}>
                {notification.badgeText}
              </span>
            )}
            {!notification.isRead && (
              <button
                type="button"
                onClick={onMarkRead}
                disabled={processing}
                className="ml-auto rounded-[7px] border border-border px-2.5 py-1 text-[9px] font-semibold text-foreground hover:bg-background disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {processing ? "Saving..." : "Mark as read"}
              </button>
            )}
          </div>
          <p className="mt-1 text-[11px] leading-[1.55] text-muted-foreground">
            {notification.message}
            {notification.pricePerNight !== null && (
              <> Now from <strong className="font-semibold text-muted-foreground">{formatCurrency(notification.pricePerNight)}/night</strong>.</>
            )}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9px] text-muted-foreground">
            <time dateTime={notification.createdAt}>
              {formatRelativeTime(notification.createdAt)}
            </time>
            {notification.targetUrl && isInternalTarget(notification.targetUrl) && (
              <Link
                to={notification.targetUrl}
                className="font-semibold text-brand-accent-text hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {actionLabel} →
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function formatRelativeTime(value: string): string {
  const elapsed = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ${days === 1 ? "day" : "days"} ago`;
  if (days < 30) return `${Math.floor(days / 7)} week${days < 14 ? "" : "s"} ago`;
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(value));
}

function isInternalTarget(value: string): boolean {
  return value.startsWith("/") && !value.startsWith("//");
}
