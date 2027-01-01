import { useTranslation } from "react-i18next";
import type { NotificationPreferences } from "../types/notification";

const notificationFields: {
  key: keyof NotificationPreferences;
  label: string;
  description: string;
}[] = [
  {
    key: "bookingNotificationsEnabled",
    label: "settings.bookingNotifications",
    description: "settings.bookingDescription",
  },
  {
    key: "priceAlertsEnabled",
    label: "settings.priceAlerts",
    description: "settings.priceDescription",
  },
  {
    key: "seasonalOffersEnabled",
    label: "settings.seasonalOffers",
    description: "settings.seasonalDescription",
  },
  {
    key: "securityNotificationsEnabled",
    label: "settings.securityAlerts",
    description: "settings.securityDescription",
  },
];

export default function NotificationPreferenceFields({
  preferences,
  disabled = false,
  onChange,
}: {
  preferences: NotificationPreferences;
  disabled?: boolean;
  onChange: (key: keyof NotificationPreferences, checked: boolean) => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="divide-y divide-border">
      {notificationFields.map(({ key, label, description }) => (
        <label
          key={key}
          className="flex cursor-pointer items-start justify-between gap-4 py-3 first:pt-0 last:pb-0"
        >
          <span>
            <span className="block text-[12px] font-semibold text-foreground">
              {t(label)}
            </span>
            <span className="mt-0.5 block text-[10px] leading-4 text-muted-foreground">
              {t(description)}
            </span>
          </span>
          <input
            type="checkbox"
            aria-label={t(label)}
            checked={preferences[key]}
            disabled={disabled}
            onChange={(event) => onChange(key, event.target.checked)}
            className="mt-1 h-4 w-4 accent-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
          />
        </label>
      ))}
    </div>
  );
}
