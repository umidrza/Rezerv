import {
  getJson,
  parseApiResponse,
  postJson,
} from "../../../shared/api/client";
import type { AuthUser } from "../types/auth";

export interface TwoFactorChallenge {
  challengeId: string;
  availableChannels: ("email" | "sms")[];
}

export type LoginResult = AuthUser | TwoFactorChallenge;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAuthUser(value: unknown): value is AuthUser {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.email === "string" &&
    typeof value.name === "string" &&
    Array.isArray(value.roles) &&
    value.roles.every((role: unknown) => typeof role === "string")
  );
}

function isTwoFactorChallenge(value: unknown): value is TwoFactorChallenge {
  return (
    isRecord(value) &&
    typeof value.challengeId === "string" &&
    Array.isArray(value.availableChannels) &&
    value.availableChannels.every(
      (channel: unknown) => channel === "email" || channel === "sms",
    )
  );
}

function isLoginResult(value: unknown): value is LoginResult {
  return isAuthUser(value) || isTwoFactorChallenge(value);
}

function isMessageResponse(
  value: unknown,
): value is { message: string } {
  return isRecord(value) && typeof value.message === "string";
}

export function loginUser(
  email: string,
  password: string,
  rememberMe = false,
): Promise<LoginResult> {
  return postJson<unknown>("/auth/login", { email, password, rememberMe }).then(
    (response) => parseApiResponse("/auth/login", response, isLoginResult),
  );
}

export function sendTwoFactorCode(
  challengeId: string,
  channel: "email" | "sms",
): Promise<void> {
  return postJson<void>("/auth/two-factor/send", { challengeId, channel });
}

export function verifyTwoFactorCode(
  challengeId: string,
  code: string,
): Promise<AuthUser> {
  return postJson<unknown>("/auth/two-factor/verify", {
    challengeId,
    code,
  }).then((response) =>
    parseApiResponse("/auth/two-factor/verify", response, isAuthUser),
  );
}

export function registerUser(
  fullName: string,
  email: string,
  password: string,
): Promise<AuthUser> {
  return postJson<unknown>("/auth/register", {
    fullName,
    email,
    password,
  }).then((response) =>
    parseApiResponse("/auth/register", response, isAuthUser),
  );
}

export function getCurrentUser(): Promise<AuthUser> {
  return getJson<unknown>("/auth/me").then((response) =>
    parseApiResponse("/auth/me", response, isAuthUser),
  );
}

export function logoutUser(): Promise<void> {
  return postJson<void>("/auth/logout");
}

export function verifyEmail(
  email: string,
  token: string,
): Promise<{ message: string }> {
  return postJson<unknown>("/auth/verify-email", { email, token }).then(
    (response) =>
      parseApiResponse("/auth/verify-email", response, isMessageResponse),
  );
}

export function resendEmailVerification(
  email: string,
): Promise<{ message: string }> {
  return postJson<unknown>("/auth/resend-verification", { email }).then(
    (response) =>
      parseApiResponse("/auth/resend-verification", response, isMessageResponse),
  );
}

export function forgotPassword(
  email: string,
): Promise<{ message: string }> {
  return postJson<unknown>("/auth/forgot-password", { email }).then(
    (response) =>
      parseApiResponse("/auth/forgot-password", response, isMessageResponse),
  );
}

export function resetPassword(
  email: string,
  token: string,
  newPassword: string,
): Promise<{ message: string }> {
  return postJson<unknown>("/auth/reset-password", {
    email,
    token,
    newPassword,
  }).then((response) =>
    parseApiResponse("/auth/reset-password", response, isMessageResponse),
  );
}
