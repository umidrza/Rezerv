import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertTriangle,
  Check,
  Clock3,
  Globe2,
  KeyRound,
  Laptop,
  Mail,
  Monitor,
  ShieldCheck,
  Smartphone,
  Trash2,
} from "lucide-react";
import { Link, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";

import ErrorMessage from "../../../shared/components/ErrorMessage";
import LoadingState from "../../../shared/components/LoadingState";
import { useAuth } from "../../auth";
import {
  PasswordInput,
  PreferenceToggle,
  PrimaryButton,
  SettingsCard,
  VerifiedChannel,
} from "../components/AccountSettingsPrimitives";
import {
  changePassword,
  confirmPhoneVerification,
  deactivateAccount,
  getAccountNotificationPreferences,
  getAccountSessions,
  getAccountSettings,
  revokeAccountSession,
  sendPhoneVerification,
  setTwoFactor,
  updateAccountNotificationPreferences,
  updateAccountPreferences,
} from "../api/accountSettingsService";
import type {
  AccountSession,
  AccountSettings,
} from "../types/accountSettings";
import type { NotificationPreferences } from "../../notifications/types/notification";
import i18n from "../../../shared/i18n";
import { routes } from "../../../shared/routing/routes";

const defaultNotifications: NotificationPreferences = {
  bookingNotificationsEnabled: true,
  priceAlertsEnabled: true,
  seasonalOffersEnabled: false,
  securityNotificationsEnabled: true,
};

const languageOptions: {
  value: AccountSettings["language"];
  key: string;
}[] = [
  { value: "en", key: "languageEnglish" },
  { value: "az", key: "languageAzerbaijani" },
  { value: "tr", key: "languageTurkish" },
  { value: "ru", key: "languageRussian" },
];

export default function AccountSettingsPage() {
  const { t } = useTranslation();
  const { clearSession } = useAuth();
  const navigate = useNavigate();
  const [settings, setSettings] = useState<AccountSettings | null>(null);
  const [notifications, setNotifications] =
    useState<NotificationPreferences>(defaultNotifications);
  const [sessions, setSessions] = useState<AccountSession[]>([]);
  const [language, setLanguage] =
    useState<AccountSettings["language"]>("en");
  const [loading, setLoading] = useState(true);
  const [loadingError, setLoadingError] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [busyAction, setBusyAction] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phoneCode, setPhoneCode] = useState("");
  const [phoneCodeSent, setPhoneCodeSent] = useState(false);
  const [deactivationOpen, setDeactivationOpen] = useState(false);
  const [deactivationPassword, setDeactivationPassword] = useState("");

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setLoadingError("");
    try {
      const [accountSettings, accountNotifications, accountSessions] =
        await Promise.all([
          getAccountSettings(),
          getAccountNotificationPreferences(),
          getAccountSessions(),
        ]);
      setSettings(accountSettings);
      setLanguage(accountSettings.language);
      setNotifications(accountNotifications);
      setSessions(accountSessions);
      if (i18n.language !== accountSettings.language) {
        await i18n.changeLanguage(accountSettings.language);
      }
    } catch (error) {
      setLoadingError(
        error instanceof Error
          ? error.message
          : i18n.t("settings.operationFailed"),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadSettings);
  }, [loadSettings]);

  async function handleSavePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError("");
    setSuccessMessage("");
    if (newPassword !== confirmPassword) {
      setActionError(t("settings.passwordMismatch"));
      return;
    }

    setBusyAction("password");
    try {
      await changePassword(currentPassword, newPassword);
      clearSession();
      navigate("/login", {
        replace: true,
        state: { message: "Your password was updated. Sign in again." },
      });
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : t("settings.operationFailed"),
      );
    } finally {
      setBusyAction("");
    }
  }

  async function handleSendPhoneCode() {
    setActionError("");
    setSuccessMessage("");
    setBusyAction("phone");
    try {
      await sendPhoneVerification();
      setPhoneCodeSent(true);
      setSuccessMessage(t("settings.codeSent"));
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : t("settings.operationFailed"),
      );
    } finally {
      setBusyAction("");
    }
  }

  async function handleConfirmPhone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError("");
    setSuccessMessage("");
    setBusyAction("phone");
    try {
      await confirmPhoneVerification(phoneCode);
      setPhoneCodeSent(false);
      setPhoneCode("");
      await loadSettings();
      setSuccessMessage(t("settings.verifiedPhone"));
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : t("settings.operationFailed"),
      );
    } finally {
      setBusyAction("");
    }
  }

  async function handleTwoFactorChange() {
    if (!settings) return;
    setActionError("");
    setSuccessMessage("");
    setBusyAction("two-factor");
    try {
      const updated = await setTwoFactor(!settings.twoFactorEnabled);
      setSettings(updated);
      setSuccessMessage(t("settings.saved"));
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : t("settings.operationFailed"),
      );
    } finally {
      setBusyAction("");
    }
  }

  async function handleSavePreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError("");
    setSuccessMessage("");
    setBusyAction("preferences");
    try {
      const updated = await updateAccountPreferences(language);
      setSettings(updated);
      await i18n.changeLanguage(updated.language);
      setSuccessMessage(t("settings.saved"));
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : t("settings.operationFailed"),
      );
    } finally {
      setBusyAction("");
    }
  }

  async function handleNotificationChange(
    key: keyof NotificationPreferences,
    checked: boolean,
  ) {
    const updated = { ...notifications, [key]: checked };
    setActionError("");
    setSuccessMessage("");
    setBusyAction("notifications");
    try {
      const saved = await updateAccountNotificationPreferences(updated);
      setNotifications(saved);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : t("settings.operationFailed"),
      );
    } finally {
      setBusyAction("");
    }
  }

  async function handleRevokeSession(session: AccountSession) {
    setActionError("");
    setBusyAction(session.id);
    try {
      await revokeAccountSession(session.id);
      if (session.isCurrent) {
        clearSession();
        navigate("/login", { replace: true });
        return;
      }
      setSessions((current) =>
        current.filter((item) => item.id !== session.id),
      );
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : t("settings.operationFailed"),
      );
    } finally {
      setBusyAction("");
    }
  }

  async function handleDeactivate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError("");
    setBusyAction("deactivate");
    try {
      await deactivateAccount(deactivationPassword);
      clearSession();
      navigate("/", { replace: true });
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : t("settings.operationFailed"),
      );
    } finally {
      setBusyAction("");
    }
  }

  if (loading) {
    return <LoadingState message={t("settings.loading")} />;
  }

  if (loadingError || !settings) {
    return (
      <div className="mx-auto max-w-[1350px] px-4 py-8 sm:px-6">
        <ErrorMessage
          message={loadingError || t("settings.operationFailed")}
          className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 p-4 text-sm text-red-700 dark:text-red-200"
        />
        <button
          type="button"
          onClick={() => void loadSettings()}
          className="mt-4 rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-4 py-2 text-sm font-semibold text-white hover:bg-brand-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {t("settings.save")}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1350px] px-4 py-8 sm:px-6 lg:py-10">
      <header className="mb-7">
        <h1 className="text-[24px] font-bold leading-tight tracking-[-0.4px] text-foreground">
          {t("settings.title")}
        </h1>
        <p className="mt-1 text-[12px] leading-5 text-muted-foreground">
          {t("settings.description")}
        </p>
      </header>

      {(actionError || successMessage) && (
        <div className="mb-5">
          {actionError ? (
            <ErrorMessage
              message={actionError}
              className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 p-3 text-[12px] text-red-700 dark:text-red-200"
            />
          ) : (
            <p
              role="status"
              className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950 p-3 text-[12px] text-emerald-800 dark:text-emerald-200"
            >
              {successMessage}
            </p>
          )}
        </div>
      )}

      <div className="space-y-6">
        <div className="space-y-6">
          <SettingsCard
            icon={<KeyRound size={17} aria-hidden="true" />}
            title={t("settings.passwordSecurity")}
            description={t("settings.passwordSecurityDescription")}
            trailing={
              <span
                className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                  settings.twoFactorEnabled
                    ? "bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-200"
                    : "bg-surface-hover text-muted-foreground"
                }`}
              >
                {settings.twoFactorEnabled
                  ? t("settings.twoFactorEnabledBadge")
                  : t("settings.twoFactorDisabledBadge")}
              </span>
            }
          >
            <form onSubmit={handleSavePassword} className="grid gap-4 sm:grid-cols-3">
              <PasswordInput
                label={t("settings.currentPassword")}
                value={currentPassword}
                onChange={setCurrentPassword}
                autoComplete="current-password"
              />
              <PasswordInput
                label={t("settings.newPassword")}
                value={newPassword}
                onChange={setNewPassword}
                autoComplete="new-password"
                minLength={8}
              />
              <PasswordInput
                label={t("settings.confirmPassword")}
                value={confirmPassword}
                onChange={setConfirmPassword}
                autoComplete="new-password"
                minLength={8}
              />
              <div className="flex justify-end sm:col-span-3">
                <PrimaryButton
                  type="submit"
                  disabled={
                    Boolean(busyAction) ||
                    !currentPassword ||
                    !newPassword ||
                    !confirmPassword
                  }
                >
                  {busyAction === "password"
                    ? t("settings.loading")
                    : t("settings.updatePassword")}
                </PrimaryButton>
              </div>
            </form>
            <div className="my-5 border-t border-border" />

            <section aria-labelledby="two-factor-title">
              <div className="mb-3 flex items-start gap-2">
                <ShieldCheck size={16} className="mt-0.5 text-brand-primary" aria-hidden="true" />
                <div>
                  <h3 id="two-factor-title" className="text-[12px] font-bold text-foreground">
                    {t("settings.twoFactorTitle")}
                  </h3>
                  <p className="mt-0.5 text-[10px] leading-4 text-muted-foreground">
                    {t("settings.twoFactorDescription")}
                  </p>
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
              <VerifiedChannel
                icon={<Mail size={15} aria-hidden="true" />}
                label={t("settings.verifiedEmail")}
                value={settings.email}
                verified={settings.emailConfirmed}
              />
              <div className="rounded-lg border border-border p-3">
                <div className="flex items-center gap-2 text-[12px] font-semibold text-foreground">
                  <Smartphone size={15} aria-hidden="true" />
                  {t("settings.verifiedPhone")}
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {settings.phoneNumber || "—"}
                </p>
                {!settings.phoneNumber && (
                  <Link
                    to={routes.profile}
                    className="mt-2 inline-flex text-[10px] font-semibold text-brand-accent-text hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {t("settings.addPhoneInProfile")}
                  </Link>
                )}
                {settings.phoneNumberConfirmed ? (
                  <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-200">
                    <Check size={13} aria-hidden="true" />
                    {t("settings.verifiedPhone")}
                  </span>
                ) : phoneCodeSent ? (
                  <form
                    onSubmit={(event) => void handleConfirmPhone(event)}
                    className="mt-3 flex flex-wrap items-end gap-2"
                  >
                    <label className="min-w-[180px] flex-1 text-[11px] font-semibold text-foreground">
                      {t("settings.phoneCode")}
                      <input
                        value={phoneCode}
                        onChange={(event) => setPhoneCode(event.target.value)}
                        autoComplete="one-time-code"
                        inputMode="numeric"
                        required
                        className="mt-1 h-9 w-full rounded-lg border border-border px-3 text-[12px] font-normal outline-none focus:border-brand-primary focus:ring-2 focus:ring-ring"
                      />
                    </label>
                    <PrimaryButton
                      type="submit"
                      disabled={Boolean(busyAction) || !phoneCode.trim()}
                    >
                      {t("settings.confirmPhone")}
                    </PrimaryButton>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleSendPhoneCode()}
                    disabled={Boolean(busyAction) || !settings.phoneNumber}
                    className="mt-2 rounded-lg border border-border px-3 py-2 text-[11px] font-semibold text-foreground hover:bg-background disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {t("settings.verifyPhone")}
                  </button>
                )}
              </div>
              </div>
              {!settings.twoFactorEnabled &&
                (!settings.emailConfirmed || !settings.phoneNumberConfirmed) && (
                  <p className="mt-3 rounded-lg bg-amber-50 dark:bg-amber-950 p-3 text-[11px] leading-5 text-amber-800 dark:text-amber-200">
                    {t("settings.requiredChannels")}
                  </p>
                )}
              <button
                type="button"
                onClick={() => void handleTwoFactorChange()}
                aria-pressed={settings.twoFactorEnabled}
                disabled={
                  Boolean(busyAction) ||
                  (!settings.twoFactorEnabled &&
                    (!settings.emailConfirmed || !settings.phoneNumberConfirmed))
                }
                className={`mt-3 rounded-lg px-4 py-2.5 text-[12px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 ${
                  settings.twoFactorEnabled
                    ? "border border-border bg-card text-foreground hover:bg-background"
                    : "bg-brand-primary dark:text-brand-primary-foreground text-white hover:bg-brand-primary-dark"
                }`}
              >
                {settings.twoFactorEnabled
                  ? t("settings.disableTwoFactor")
                  : t("settings.enableTwoFactor")}
              </button>
            </section>

            <div className="my-5 border-t border-border" />
            <section aria-labelledby="active-sessions-title">
              <div className="mb-3 flex items-start gap-2">
                <Laptop size={16} className="mt-0.5 text-brand-primary" aria-hidden="true" />
                <div>
                  <h3 id="active-sessions-title" className="text-[12px] font-bold text-foreground">
                    {t("settings.sessions")}
                  </h3>
                  <p className="mt-0.5 text-[10px] leading-4 text-muted-foreground">
                    {t("settings.sessionsDescription")}
                  </p>
                </div>
              </div>
            {sessions.length === 0 ? (
              <p className="py-2 text-[11px] text-muted-foreground">
                {t("settings.noSessions")}
              </p>
            ) : (
              <ul className="grid gap-3 md:grid-cols-2">
                {sessions.map((session) => (
                  <li
                    key={session.id}
                    className="flex flex-col gap-3 rounded-lg border border-border bg-background p-3 sm:flex-row sm:items-center"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-brand-primary">
                      {session.userAgent.toLowerCase().includes("mobile") ? (
                        <Smartphone size={16} aria-hidden="true" />
                      ) : (
                        <Monitor size={16} aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-foreground">
                        {describeDevice(session.userAgent)}
                        {session.isCurrent && (
                          <span className="rounded-full bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 text-[9px] font-semibold text-emerald-700 dark:text-emerald-200">
                            {t("settings.currentSession")}
                          </span>
                        )}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
                        <Clock3 size={12} aria-hidden="true" />
                        {t("settings.sessionCreated")}:{" "}
                        {formatDate(session.createdAt, i18n.language)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleRevokeSession(session)}
                      disabled={Boolean(busyAction)}
                      aria-label={
                        session.isCurrent
                          ? t("settings.revokeSession")
                          : `${t("settings.revoke")} ${describeDevice(session.userAgent)}`
                      }
                      className="rounded-lg border border-border px-3 py-2 text-[10px] font-semibold text-muted-foreground hover:border-red-200 dark:hover:border-red-800 hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-700 dark:hover:text-red-200 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      {t("settings.revoke")}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            </section>
          </SettingsCard>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <SettingsCard
            className="xl:order-2"
            icon={<Globe2 size={17} aria-hidden="true" />}
            title={t("settings.languageTitle")}
            description={t("settings.languageDescription")}
          >
            <form onSubmit={(event) => void handleSavePreferences(event)} className="space-y-4">
              <label className="block text-[11px] font-semibold text-foreground">
                {t("settings.languageTitle")}
                <select
                  value={language}
                  onChange={(event) => {
                    const option = languageOptions.find(
                      (item) => item.value === event.target.value,
                    );
                    if (option) setLanguage(option.value);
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
                disabled={Boolean(busyAction) || language === settings.language}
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
            <div className="divide-y divide-border">
              <PreferenceToggle
                label={t("settings.bookingNotifications")}
                description={t("settings.bookingDescription")}
                checked={notifications.bookingNotificationsEnabled}
                disabled={Boolean(busyAction)}
                onChange={(checked) =>
                  void handleNotificationChange("bookingNotificationsEnabled", checked)
                }
              />
              <PreferenceToggle
                label={t("settings.priceAlerts")}
                description={t("settings.priceDescription")}
                checked={notifications.priceAlertsEnabled}
                disabled={Boolean(busyAction)}
                onChange={(checked) =>
                  void handleNotificationChange("priceAlertsEnabled", checked)
                }
              />
              <PreferenceToggle
                label={t("settings.seasonalOffers")}
                description={t("settings.seasonalDescription")}
                checked={notifications.seasonalOffersEnabled}
                disabled={Boolean(busyAction)}
                onChange={(checked) =>
                  void handleNotificationChange("seasonalOffersEnabled", checked)
                }
              />
            </div>
          </SettingsCard>

          <section className="rounded-[14px] border border-red-200 dark:border-red-800 bg-card p-5 shadow-sm xl:col-span-2 xl:order-3">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-200">
                <AlertTriangle size={17} aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-[14px] font-bold text-red-800 dark:text-red-200">
                  {t("settings.dangerZone")}
                </h2>
                <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
                  {t("settings.dangerDescription")}
                </p>
              </div>
            </div>
            {!deactivationOpen ? (
              <button
                type="button"
                onClick={() => setDeactivationOpen(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-800 px-3 py-2 text-[11px] font-semibold text-red-700 dark:text-red-200 hover:bg-red-50 dark:hover:bg-red-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:focus-visible:outline-red-300"
              >
                <Trash2 size={14} aria-hidden="true" />
                {t("settings.deactivate")}
              </button>
            ) : (
              <form onSubmit={(event) => void handleDeactivate(event)} className="mt-4 space-y-3">
                <label className="block text-[11px] font-semibold text-foreground">
                  {t("settings.deactivatePassword")}
                  <input
                    type="password"
                    value={deactivationPassword}
                    onChange={(event) => setDeactivationPassword(event.target.value)}
                    autoComplete="current-password"
                    required
                    className="mt-1 h-10 w-full rounded-lg border border-border px-3 text-[12px] outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 dark:focus:ring-red-300/40"
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={Boolean(busyAction)}
                    className="rounded-lg bg-red-700 px-3 py-2 text-[11px] font-semibold text-white hover:bg-red-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 dark:focus-visible:outline-red-300"
                  >
                    {t("settings.confirmDeactivation")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeactivationOpen(false);
                      setDeactivationPassword("");
                    }}
                    className="rounded-lg border border-border px-3 py-2 text-[11px] font-semibold text-muted-foreground hover:bg-background focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    {t("settings.cancel")}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function describeDevice(userAgent: string): string {
  const browser = userAgent.includes("Edg")
    ? "Edge"
    : userAgent.includes("Firefox")
      ? "Firefox"
      : userAgent.includes("Chrome")
        ? "Chrome"
        : userAgent.includes("Safari")
          ? "Safari"
          : "Browser";
  const platform = userAgent.includes("Windows")
    ? "Windows"
    : userAgent.includes("Android")
      ? "Android"
      : userAgent.includes("iPhone") || userAgent.includes("iPad")
        ? "iOS"
        : userAgent.includes("Mac")
          ? "macOS"
          : userAgent.includes("Linux")
            ? "Linux"
            : "";
  return [browser, platform].filter(Boolean).join(" on ") || "Unknown device";
}

function formatDate(value: string, language: string): string {
  return new Intl.DateTimeFormat(language, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
