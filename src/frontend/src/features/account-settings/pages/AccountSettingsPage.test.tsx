import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import API_BASE_URL from "../../../shared/api/client";
import i18n from "../../../shared/i18n";
import { createTestUser } from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import AccountSettingsPage from "./AccountSettingsPage";

describe("account settings page", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
  });

  it("retries loading after an error using an accurately labeled action", async () => {
    let sessionRequests = 0;
    server.use(
      http.get(`${API_BASE_URL}/account-settings`, () => {
        return HttpResponse.json({
          language: "en",
          currency: "USD",
          twoFactorEnabled: false,
          email: "guest@example.com",
          emailConfirmed: true,
          phoneNumber: null,
          phoneNumberConfirmed: false,
        });
      }),
      http.get(`${API_BASE_URL}/account-settings/sessions`, () => {
        sessionRequests += 1;
        return sessionRequests === 1
          ? HttpResponse.json({}, { status: 500 })
          : HttpResponse.json([]);
      }),
      http.get(`${API_BASE_URL}/notifications/preferences`, () =>
        HttpResponse.json({
          bookingNotificationsEnabled: true,
          priceAlertsEnabled: true,
          seasonalOffersEnabled: false,
          securityNotificationsEnabled: true,
        }),
      ),
    );
    const user = userEvent.setup();

    renderWithProviders(<AccountSettingsPage />, {
      user: createTestUser(),
      route: "/account-settings",
    });

    const retryButton = await screen.findByRole("button", {
      name: "Try again",
    });
    await user.click(retryButton);

    expect(await screen.findByRole("heading", {
      name: "Account Settings",
    })).toBeInTheDocument();
    expect(sessionRequests).toBe(2);
  });

  it("loads settings and persists seasonal-offer notification changes", async () => {
    let updatedPreferences: Record<string, boolean> | undefined;
    server.use(
      http.get(`${API_BASE_URL}/account-settings`, () =>
        HttpResponse.json({
          language: "en",
          currency: "USD",
          twoFactorEnabled: true,
          email: "guest@example.com",
          emailConfirmed: true,
          phoneNumber: "+994 50 555 0142",
          phoneNumberConfirmed: true,
        }),
      ),
      http.get(`${API_BASE_URL}/account-settings/sessions`, () =>
        HttpResponse.json([
          {
            id: "session-1",
            userAgent: "Mozilla/5.0 (Windows NT 10.0) Chrome/120.0",
            createdAt: "2026-12-27T10:00:00Z",
            isCurrent: true,
          },
        ]),
      ),
      http.get(`${API_BASE_URL}/notifications/preferences`, () =>
        HttpResponse.json({
          bookingNotificationsEnabled: true,
          priceAlertsEnabled: true,
          seasonalOffersEnabled: false,
          securityNotificationsEnabled: true,
        }),
      ),
      http.put(`${API_BASE_URL}/notifications/preferences`, async ({ request }) => {
        updatedPreferences = await request.json() as Record<string, boolean>;
        return HttpResponse.json(updatedPreferences);
      }),
    );

    const user = userEvent.setup();
    renderWithProviders(<AccountSettingsPage />, {
      user: createTestUser(),
      route: "/account-settings",
    });

    expect(await screen.findByRole("heading", {
      name: "Account Settings",
    })).toBeInTheDocument();
    expect(await screen.findByText("Chrome on Windows")).toBeInTheDocument();

    expect(screen.getByRole("checkbox", {
      name: /Security alerts/,
    })).toBeChecked();

    await user.click(screen.getByRole("checkbox", {
      name: "Seasonal offers",
    }));

    expect(updatedPreferences).toEqual({
      bookingNotificationsEnabled: true,
      priceAlertsEnabled: true,
      seasonalOffersEnabled: true,
      securityNotificationsEnabled: true,
    });
  });

  it("persists the selected language and updates the document locale", async () => {
    let updatedLanguage = "";
    server.use(
      http.get(`${API_BASE_URL}/account-settings`, () =>
        HttpResponse.json({
          language: "en",
          currency: "USD",
          twoFactorEnabled: false,
          email: "guest@example.com",
          emailConfirmed: true,
          phoneNumber: null,
          phoneNumberConfirmed: false,
        }),
      ),
      http.get(`${API_BASE_URL}/account-settings/sessions`, () =>
        HttpResponse.json([]),
      ),
      http.get(`${API_BASE_URL}/notifications/preferences`, () =>
        HttpResponse.json({
          bookingNotificationsEnabled: true,
          priceAlertsEnabled: true,
          seasonalOffersEnabled: false,
          securityNotificationsEnabled: true,
        }),
      ),
      http.put(`${API_BASE_URL}/account-settings/preferences`, async ({ request }) => {
        const body = await request.json() as { language: string };
        updatedLanguage = body.language;
        return HttpResponse.json({
          language: body.language,
          currency: "USD",
          twoFactorEnabled: false,
          email: "guest@example.com",
          emailConfirmed: true,
          phoneNumber: null,
          phoneNumberConfirmed: false,
        });
      }),
    );

    const user = userEvent.setup();
    renderWithProviders(<AccountSettingsPage />, {
      user: createTestUser(),
      route: "/account-settings",
    });

    await screen.findByRole("heading", { name: "Account Settings" });
    await user.selectOptions(screen.getByLabelText("Language"), "tr");
    await user.click(screen.getByRole("button", { name: "Save preferences" }));

    expect(updatedLanguage).toBe("tr");
    expect(await screen.findByRole("heading", { name: "Hesap Ayarları" }))
      .toBeInTheDocument();
    expect(
      screen.getByText(
        "Hesap ayarları, gezinme ve giriş doğrulama metinlerinin yalnızca bir bölümü çevrilir. Diğer içeriklerin çoğu İngilizce kalır.",
      ),
    ).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("tr");
  });
});
