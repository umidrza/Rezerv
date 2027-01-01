import type { FormEvent } from "react";
import { Globe2, Mail } from "lucide-react";
import { useTranslation } from "react-i18next";
import NotificationPreferenceFields from "../../notifications/components/NotificationPreferenceFields";
import type { NotificationPreferences } from "../../notifications/types/notification";
import { PrimaryButton, SettingsCard } from "./AccountSettingsPrimitives";
import type { AccountSettings } from "../types/accountSettings";

const languageOptions: {
  value: AccountSettings["language"];
  key: string;
}[] = [
  { value: "en", key: "languageEnglish" },
  { value: "az", key: "languageAzerbaijani" },
  { value: "tr", key: "languageTurkish" },
  { value: "ru", key: "languageRussian" },
];

export default function AccountPreferencesSection({
  language,
  savedLanguage,
  notifications,
  busyAction,
  onLanguageChange,
  onSaveLanguage,
  onNotificationChange,
}: {
  language: AccountSettings["language"];
  savedLanguage: AccountSettings["language"];
  notifications: NotificationPreferences;
  busyAction: string;
  onLanguageChange: (language: AccountSettings["language"]) => void;
  onSaveLanguage: (event: FormEvent<HTMLFormElement>) => void;
  onNotificationChange: (
    key: keyof NotificationPreferences,
    checked: boolean,
  ) => void;
}) {
  const { t } = useTranslation();

  return (
    <>
      <SettingsCard
        className="xl:order-2"
        icon={<Globe2 size={17} aria-hidden="true" />}
        title={t("settings.languageTitle")}
        description={t("settings.languageDescription")}
      >
        <form onSubmit={onSaveLanguage} className="space-y-4">
          <label className="block text-[11px] font-semibold text-foreground">
            {t("settings.languageTitle")}
            <select
              value={language}
              onChange={(event) => {
                const option = languageOptions.find(
                  (item) => item.value === event.target.value,
                );
                if (option) onLanguageChange(option.value);
              }}
              className="mt-1 h-10 w-full rounded-lg border border-border bg-card px-3 text-[12px] font-normal text-foreground outline-none focus:border-brand-primary focus:ring-2 focus:ring-ring"
            >
              {languageOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(`settings.${option.key}`)}
                </option>
              ))}
            </select>
          </label>
          <div>
            <p className="text-[11px] font-semibold text-foreground">
              {t("settings.currencyTitle")}
            </p>
            <p className="mt-1 rounded-lg border border-border bg-background px-3 py-2.5 text-[12px] text-muted-foreground">
              USD — US Dollar
            </p>
            <p className="mt-1 text-[10px] leading-4 text-muted-foreground">
              {t("settings.currencyDescription")}
            </p>
          </div>
          <PrimaryButton
            type="submit"
            disabled={Boolean(busyAction) || language === savedLanguage}
          >
            {busyAction === "preferences"
              ? t("settings.loading")
              : t("settings.savePreferences")}
          </PrimaryButton>
        </form>
      </SettingsCard>

      <SettingsCard
        className="xl:order-1"
        icon={<Mail size={17} aria-hidden="true" />}
        title={t("settings.notificationTitle")}
        description={t("settings.notificationDescription")}
      >
        <NotificationPreferenceFields
          preferences={notifications}
          disabled={Boolean(busyAction)}
          onChange={onNotificationChange}
        />
      </SettingsCard>
    </>
  );
}
