import { useCallback, useEffect } from "react";

import { getUnreadNotificationCount } from "../../features/notifications/api/notificationService";
import { useAsyncData } from "../../shared/hooks/useAsyncData";

export function useUnreadNotificationCount(enabled: boolean) {
  const fetchUnreadNotifications = useCallback(
    () => getUnreadNotificationCount(),
    [],
  );
  const unreadNotifications = useAsyncData<number>({
    fetchData: fetchUnreadNotifications,
    fallbackError: "Notification count unavailable.",
    initialData: 0,
    enabled,
  });
  const loadUnreadNotifications = unreadNotifications.load;

  useEffect(() => {
    if (!enabled) return;

    const refreshUnreadCount = () => {
      void loadUnreadNotifications();
    };
    window.addEventListener("notifications:changed", refreshUnreadCount);
    return () =>
      window.removeEventListener("notifications:changed", refreshUnreadCount);
  }, [enabled, loadUnreadNotifications]);

  return unreadNotifications;
}
