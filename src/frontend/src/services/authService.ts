import { getJson, postJson } from "./api";
import type { AuthUser } from "../types/auth";

export function loginUser(email: string, password: string): Promise<AuthUser> {
  return postJson<AuthUser>("/auth/login", { email, password });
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
