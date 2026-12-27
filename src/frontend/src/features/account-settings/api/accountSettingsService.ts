import { deleteJson, getJson, postJson, putJson } from "../../../shared/api/client";
import type { NotificationPreferences } from "../../notifications/types/notification";
import type { AccountSession, AccountSettings } from "../types/accountSettings";

export function getAccountSettings(): Promise<AccountSettings> {
  return getJson<AccountSettings>("/account-settings");
}

export function updateAccountPreferences(
  language: AccountSettings["language"],
): Promise<AccountSettings> {
  return putJson<AccountSettings>("/account-settings/preferences", {
    language,
    currency: "USD",
  });
}

export function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  return putJson<void>("/account-settings/password", {
    currentPassword,
    newPassword,
  });
}

export function sendPhoneVerification(): Promise<void> {
  return postJson<void>("/account-settings/phone/send-verification");
}

export function confirmPhoneVerification(code: string): Promise<void> {
  return postJson<void>("/account-settings/phone/verify", { code });
}

export function setTwoFactor(enabled: boolean): Promise<AccountSettings> {
  return putJson<AccountSettings>("/account-settings/two-factor", { enabled });
}

export function getAccountSessions(): Promise<AccountSession[]> {
  return getJson<AccountSession[]>("/account-settings/sessions");
}

export function revokeAccountSession(sessionId: string): Promise<void> {
  return deleteJson<void>(
    `/account-settings/sessions/${encodeURIComponent(sessionId)}`,
  );
}

export function deactivateAccount(password: string): Promise<void> {
  return postJson<void>("/account-settings/deactivate", { password });
}

export function updateAccountNotificationPreferences(
  preferences: NotificationPreferences,
): Promise<NotificationPreferences> {
  return putJson<NotificationPreferences>(
    "/notifications/preferences",
    preferences,
  );
}

export function getAccountNotificationPreferences(): Promise<NotificationPreferences> {
  return getJson<NotificationPreferences>("/notifications/preferences");
}
