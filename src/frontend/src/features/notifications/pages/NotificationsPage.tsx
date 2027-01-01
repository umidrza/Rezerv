import { useCallback, useMemo, useState } from "react";
import {
  Bell,
  CheckCheck,
  SlidersHorizontal,
} from "lucide-react";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import LoadingState from "../../../shared/components/LoadingState";
import { getErrorMessage } from "../../../shared/lib/getErrorMessage";
import NotificationCard from "../components/NotificationCard";
import NotificationPreferencesDialog from "../components/NotificationPreferencesDialog";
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
        getErrorMessage(error, "Unable to mark notification as read."),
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
        getErrorMessage(error, "Unable to mark notifications as read."),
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
        getErrorMessage(error, "Unable to save notification preferences."),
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

        <div className="mt-4 flex gap-2 overflow-x-auto border-b border-border pb-3" role="group" aria-label="Filter notifications">
          {tabs.map((tab) => (
            <button
              key={tab.filter}
              type="button"
              aria-pressed={activeFilter === tab.filter}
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

        <section className="mt-4 space-y-2">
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
