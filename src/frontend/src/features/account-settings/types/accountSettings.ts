export interface AccountSettings {
  language: "en" | "az" | "tr" | "ru";
  currency: "USD";
  twoFactorEnabled: boolean;
  email: string;
  emailConfirmed: boolean;
  phoneNumber: string | null;
  phoneNumberConfirmed: boolean;
}

export interface AccountSession {
  id: string;
  userAgent: string;
  createdAt: string;
  isCurrent: boolean;
}
