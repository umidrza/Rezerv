import { getJson, postJson } from "../../../shared/api/client";
import type { AuthUser } from "../types/auth";

export function loginUser(
  email: string,
  password: string,
  rememberMe = false,
): Promise<AuthUser> {
  return postJson<AuthUser>("/auth/login", { email, password, rememberMe });
}

export function registerUser(
  fullName: string,
  email: string,
  password: string,
): Promise<AuthUser> {
  return postJson<AuthUser>("/auth/register", {
    fullName,
    email,
    password,
  });
}

export function getCurrentUser(): Promise<AuthUser> {
  return getJson<AuthUser>("/auth/me");
}

export function logoutUser(): Promise<void> {
  return postJson<void>("/auth/logout");
}

export function verifyEmail(
  email: string,
  token: string,
): Promise<{ message: string }> {
  return postJson<{ message: string }>("/auth/verify-email", { email, token });
}

export function resendEmailVerification(
  email: string,
): Promise<{ message: string }> {
  return postJson<{ message: string }>("/auth/resend-verification", { email });
}

export function forgotPassword(
  email: string,
): Promise<{ message: string }> {
  return postJson<{ message: string }>("/auth/forgot-password", { email });
}

export function resetPassword(
  email: string,
  token: string,
  newPassword: string,
): Promise<{ message: string }> {
  return postJson<{ message: string }>("/auth/reset-password", {
    email,
    token,
    newPassword,
  });
}
