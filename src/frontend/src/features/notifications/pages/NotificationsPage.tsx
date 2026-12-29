import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  Bell,
  CalendarCheck,
  CheckCheck,
  Clock3,
  Image,
  Shield,
  SlidersHorizontal,
  Tag,
  X,
} from "lucide-react";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import LoadingState from "../../../shared/components/LoadingState";
import { formatCurrency } from "../../../shared/lib/formatCurrency";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import {
  dispatchNotificationsChanged,
  getNotificationPreferences,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  updateNotificationPreferences,
} from "../api/notificationService";
import type {
  NotificationCategory,
  NotificationCenter,
  NotificationItem,
  NotificationPreferences,
} from "../types/notification";

type NotificationFilter = "All" | "Unread" | NotificationCategory;

const DEFAULT_PREFERENCES: NotificationPreferences = {
  bookingNotificationsEnabled: true,
  priceAlertsEnabled: true,
  seasonalOffersEnabled: false,
  securityNotificationsEnabled: true,
};

export default function NotificationsPage() {
  const fetchNotifications = useCallback(() => getNotifications(), []);
  const notificationsState = useAsyncData<NotificationCenter>({
    fetchData: fetchNotifications,
    fallbackError: "Failed to load notifications.",
    initialData: {
      items: [],
      totalCount: 0,
      unreadCount: 0,
      bookingCount: 0,
      priceAlertCount: 0,
      securityCount: 0,
    },
  });
  const fetchPreferences = useCallback(() => getNotificationPreferences(), []);
  const preferencesState = useAsyncData<NotificationPreferences>({
    fetchData: fetchPreferences,
    fallbackError: "Failed to load notification preferences.",
    initialData: DEFAULT_PREFERENCES,
  });

  const [activeFilter, setActiveFilter] = useState<NotificationFilter>("All");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [preferencesDraft, setPreferencesDraft] =
    useState<NotificationPreferences>(DEFAULT_PREFERENCES);
  const [preferencesSaving, setPreferencesSaving] = useState(false);
  const [preferencesError, setPreferencesError] = useState("");
  const [preferencesSaved, setPreferencesSaved] = useState(false);

  const notifications = notificationsState.data;
  const visibleNotifications = useMemo(
    () =>
      notifications.items.filter((notification) => {
        if (activeFilter === "Unread") return !notification.isRead;
        if (activeFilter === "All") return true;
        return notification.category === activeFilter;
      }),
    [activeFilter, notifications.items],
  );

  async function handleMarkRead(notification: NotificationItem) {
    setProcessingId(notification.id);
    setActionError("");

    try {
      await markNotificationRead(notification.id);
      notificationsState.setData((current) => ({
        ...current,
        items: current.items.map((item) =>
          item.id === notification.id ? { ...item, isRead: true } : item,
        ),
        unreadCount: Math.max(0, current.unreadCount - 1),
      }));
      dispatchNotificationsChanged();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Unable to mark notification as read.",
      );
    } finally {
      setProcessingId(null);
    }
  }

  async function handleMarkAllRead() {
    setProcessingId("all");
    setActionError("");

    try {
      await markAllNotificationsRead();
      notificationsState.setData((current) => ({
        ...current,
        items: current.items.map((item) => ({ ...item, isRead: true })),
        unreadCount: 0,
      }));
      dispatchNotificationsChanged();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Unable to mark notifications as read.",
      );
    } finally {
      setProcessingId(null);
    }
  }

  function openPreferences() {
    setPreferencesDraft(preferencesState.data);
    setPreferencesError("");
    setPreferencesSaved(false);
    setPreferencesOpen(true);
  }

  async function handleSavePreferences() {
    setPreferencesSaving(true);
    setPreferencesError("");
    setPreferencesSaved(false);

    try {
      const saved = await updateNotificationPreferences(preferencesDraft);
      preferencesState.setData(saved);
      setPreferencesDraft(saved);
      setPreferencesSaved(true);
    } catch (error) {
      setPreferencesError(
        error instanceof Error ? error.message : "Unable to save notification preferences.",
      );
    } finally {
      setPreferencesSaving(false);
    }
  }

  if (notificationsState.loading) {
    return <LoadingState message="Loading notifications..." />;
  }

  if (notificationsState.error) {
    return (
      <div className="min-h-screen bg-background px-4 py-8 sm:px-6 lg:px-8">
        <ErrorMessage message={notificationsState.error} className="mx-auto max-w-5xl rounded-xl bg-card p-4 text-sm text-red-600 dark:text-red-300" />
      </div>
    );
  }

  const tabs: { label: string; filter: NotificationFilter; count: number }[] = [
    { label: "All", filter: "All", count: notifications.totalCount },
    { label: "Unread", filter: "Unread", count: notifications.unreadCount },
    { label: "Bookings", filter: "Bookings", count: notifications.bookingCount },
    { label: "Price Alerts", filter: "PriceAlerts", count: notifications.priceAlertCount },
    { label: "Security", filter: "Security", count: notifications.securityCount },
  ];

  return (
    <div className="min-h-screen bg-background px-4 py-6 sm:px-6 lg:px-6">
      <div className="mx-auto w-full max-w-[1350px]">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <h1 className="text-[26px] font-bold leading-8 tracking-[-0.4px] text-foreground">
              Notifications
            </h1>
            <p className="mt-1 text-[12px] text-muted-foreground">
              Stay updated on check-ins, bookings, price changes, and account activity.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleMarkAllRead()}
              disabled={notifications.unreadCount === 0 || processingId !== null}
              className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-brand-primary dark:text-brand-primary-foreground px-3 text-[11px] font-semibold text-white hover:bg-brand-primary-dark disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <CheckCheck size={14} aria-hidden="true" />
              Mark all as read
            </button>
            <button
              type="button"
              onClick={openPreferences}
              disabled={preferencesState.loading || Boolean(preferencesState.error)}
              className="inline-flex h-9 items-center gap-2 rounded-[8px] border border-border bg-card px-3 text-[11px] font-semibold text-foreground hover:bg-background disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
              Preferences
            </button>
          </div>
        </header>

        {actionError && (
          <div className="mt-4">
            <ErrorMessage message={actionError} />
          </div>
        )}
        {preferencesState.error && (
          <div className="mt-4">
            <ErrorMessage message={preferencesState.error} />
          </div>
        )}

        <div className="mt-4 flex gap-2 overflow-x-auto border-b border-border pb-3" role="tablist" aria-label="Filter notifications">
          {tabs.map((tab) => (
            <button
              key={tab.filter}
              id={`notification-tab-${tab.filter}`}
              type="button"
              role="tab"
              aria-selected={activeFilter === tab.filter}
              aria-controls="notification-list"
              onClick={() => setActiveFilter(tab.filter)}
              className={`shrink-0 rounded-[8px] border px-3 py-1.5 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                activeFilter === tab.filter
                  ? "border-brand-primary bg-brand-primary dark:text-brand-primary-foreground text-white"
                  : "border-border bg-card text-muted-foreground hover:bg-brand-subtle hover:text-brand-accent-text"
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>

        <section
          id="notification-list"
          role="tabpanel"
          aria-labelledby={`notification-tab-${activeFilter}`}
          className="mt-4 space-y-2"
        >
          {visibleNotifications.length === 0 ? (
            <div className="rounded-[12px] border border-border bg-card p-8 text-center">
              <Bell size={22} className="mx-auto text-muted-foreground" aria-hidden="true" />
              <h2 className="mt-3 text-[15px] font-semibold text-foreground">
                {activeFilter === "Unread" ? "You're all caught up" : "No notifications yet"}
              </h2>
              <p className="mt-1 text-[12px] text-muted-foreground">
                {activeFilter === "Unread"
                  ? "Unread notifications will appear here."
                  : "Updates related to your account and stays will appear here."}
              </p>
            </div>
          ) : (
            visibleNotifications.map((notification) => (
              <NotificationCard
                key={notification.id}
                notification={notification}
                processing={processingId === notification.id || processingId === "all"}
                onMarkRead={() => void handleMarkRead(notification)}
              />
            ))
          )}
          {notifications.totalCount > notifications.items.length && (
            <p className="pt-2 text-center text-[11px] text-muted-foreground">
              Showing the latest {notifications.items.length} of {notifications.totalCount} notifications.
            </p>
          )}
        </section>
      </div>

      {preferencesOpen && (
        <NotificationPreferencesDialog
          draft={preferencesDraft}
          saving={preferencesSaving}
          error={preferencesError}
          saved={preferencesSaved}
          onChange={setPreferencesDraft}
          onClose={() => setPreferencesOpen(false)}
          onSave={() => void handleSavePreferences()}
        />
      )}
    </div>
  );
}

function NotificationCard({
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

function NotificationPreferencesDialog({
  draft,
  saving,
  error,
  saved,
  onChange,
  onClose,
  onSave,
}: {
  draft: NotificationPreferences;
  saving: boolean;
  error: string;
  saved: boolean;
  onChange: (draft: NotificationPreferences) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  const preferences: {
    key: keyof NotificationPreferences;
    title: string;
    description: string;
  }[] = [
    {
      key: "bookingNotificationsEnabled",
      title: "Booking updates",
      description: "Requests, confirmations, check-in reminders, and review prompts.",
    },
    {
      key: "priceAlertsEnabled",
      title: "Price alerts",
      description: "New lower rates for hotels you've saved.",
    },
    {
      key: "seasonalOffersEnabled",
      title: "Seasonal offers",
      description: "Limited-time travel deals and seasonal promotions.",
    },
    {
      key: "securityNotificationsEnabled",
      title: "Security alerts",
      description: "Notifications when your account is signed in.",
    },
  ];

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="notification-preferences-title"
        className="w-full max-w-lg rounded-[14px] border border-border bg-card p-5 shadow-xl"
      >
        <header className="flex items-start justify-between gap-3">
          <div>
            <h2 id="notification-preferences-title" className="text-[18px] font-bold text-foreground">
              Notification Preferences
            </h2>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Choose which in-app updates you want to receive.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preferences"
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
          >
            <X size={16} />
          </button>
        </header>
        <div className="mt-4 divide-y divide-border">
          {preferences.map((preference) => (
            <label key={preference.key} className="flex cursor-pointer items-start justify-between gap-4 py-3">
              <span>
                <span className="block text-[12px] font-semibold text-foreground">{preference.title}</span>
                <span className="mt-0.5 block text-[10px] leading-4 text-muted-foreground">{preference.description}</span>
              </span>
              <input
                type="checkbox"
                checked={draft[preference.key]}
                onChange={(event) =>
                  onChange({ ...draft, [preference.key]: event.target.checked })
                }
                className="mt-1 h-4 w-4 accent-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
            </label>
          ))}
        </div>
        {error && <ErrorMessage message={error} className="mt-3 text-sm text-red-600 dark:text-red-300" />}
        {saved && <p className="mt-3 text-[11px] font-medium text-green-700 dark:text-green-200" role="status">Preferences saved.</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-[8px] border border-border px-3 text-[11px] font-semibold text-muted-foreground hover:bg-background"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="h-9 rounded-[8px] bg-brand-primary dark:text-brand-primary-foreground px-3 text-[11px] font-semibold text-white hover:bg-brand-primary-dark disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save preferences"}
          </button>
        </div>
      </section>
    </div>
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
