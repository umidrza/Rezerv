export type NotificationCategory = "Bookings" | "PriceAlerts" | "Security";

export interface NotificationItem {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  badgeText: string | null;
  targetUrl: string | null;
  pricePerNight: number | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationCenter {
  items: NotificationItem[];
  totalCount: number;
  unreadCount: number;
  bookingCount: number;
  priceAlertCount: number;
  securityCount: number;
}

export interface NotificationPreferences {
  bookingNotificationsEnabled: boolean;
  priceAlertsEnabled: boolean;
  seasonalOffersEnabled: boolean;
  securityNotificationsEnabled: boolean;
}
