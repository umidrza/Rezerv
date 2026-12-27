import { getJson, patchJson, postJson, putJson } from "../../../shared/api/client";
import type {
  NotificationCenter,
  NotificationPreferences,
} from "../types/notification";

export function getNotifications(): Promise<NotificationCenter> {
  return getJson<NotificationCenter>("/notifications");
}

export async function getUnreadNotificationCount(): Promise<number> {
  const response = await getJson<{ unreadCount: number }>("/notifications/unread-count");
  return response.unreadCount;
}

export function markNotificationRead(notificationId: string): Promise<void> {
  return patchJson<void>(
    `/notifications/${encodeURIComponent(notificationId)}/read`,
  );
}

export function markAllNotificationsRead(): Promise<void> {
  return postJson<void>("/notifications/read-all");
}

export function getNotificationPreferences(): Promise<NotificationPreferences> {
  return getJson<NotificationPreferences>("/notifications/preferences");
}

export function updateNotificationPreferences(
  preferences: NotificationPreferences,
): Promise<NotificationPreferences> {
  return putJson<NotificationPreferences>("/notifications/preferences", preferences);
}

export function dispatchNotificationsChanged(): void {
  window.dispatchEvent(new Event("notifications:changed"));
}
