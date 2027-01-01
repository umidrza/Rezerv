import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import API_BASE_URL from "../../../shared/api/client";
import { renderWithProviders } from "../../../test/test-utils";
import { server } from "../../../test/mocks/server";
import NotificationsPage from "./NotificationsPage";

const notifications = {
  items: [
    {
      id: "booking-1",
      category: "Bookings",
      title: "Check-in is within 48 hours",
      message: "Your stay starts soon.",
      badgeText: "Upcoming Stay",
      targetUrl: "/bookings/booking-1",
      pricePerNight: null,
      isRead: false,
      createdAt: "2026-12-26T10:00:00Z",
    },
    {
      id: "price-1",
      category: "PriceAlerts",
      title: "A lower rate is available",
      message: "A saved hotel has a new lower rate.",
      badgeText: "Saved Hotel",
      targetUrl: "/hotels/hotel-1",
      pricePerNight: 198,
      isRead: false,
      createdAt: "2026-12-25T10:00:00Z",
    },
    {
      id: "security-1",
      category: "Security",
      title: "New sign-in detected",
      message: "A new sign-in was detected.",
      badgeText: null,
      targetUrl: null,
      pricePerNight: null,
      isRead: true,
      createdAt: "2026-12-12T10:00:00Z",
    },
  ],
  totalCount: 3,
  unreadCount: 2,
  bookingCount: 1,
  priceAlertCount: 1,
  securityCount: 1,
};

describe("NotificationsPage", () => {
  it("filters notifications and marks them read", async () => {
    server.use(
      http.get(`${API_BASE_URL}/notifications`, () =>
        HttpResponse.json(notifications),
      ),
      http.patch(`${API_BASE_URL}/notifications/:id/read`, () =>
        new HttpResponse(null, { status: 204 }),
      ),
      http.post(`${API_BASE_URL}/notifications/read-all`, () =>
        new HttpResponse(null, { status: 204 }),
      ),
    );
    const user = userEvent.setup();

    renderWithProviders(<NotificationsPage />);

    expect(await screen.findByRole("heading", { name: "Notifications" }))
      .toBeInTheDocument();
    expect(screen.getByRole("button", { name: "All (3)" }))
      .toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Unread (2)" }))
      .toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText("New sign-in detected")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Unread (2)" }));
    expect(screen.getByText("Check-in is within 48 hours")).toBeInTheDocument();
    expect(screen.getByText("A lower rate is available")).toBeInTheDocument();
    expect(screen.queryByText("New sign-in detected")).not.toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: "Mark as read" })[0]);
    expect(screen.getByRole("button", { name: "Unread (1)" }))
      .toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: "Mark all as read" }));
    expect(screen.getByRole("button", { name: "Unread (0)" }))
      .toHaveAttribute("aria-pressed", "true");
  });

  it("saves notification preferences", async () => {
    let savedPreferences: Record<string, boolean> | null = null;
    server.use(
      http.get(`${API_BASE_URL}/notifications`, () =>
        HttpResponse.json(notifications),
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
        savedPreferences = await request.json() as Record<string, boolean>;
        return HttpResponse.json(savedPreferences);
      }),
    );
    const user = userEvent.setup();

    renderWithProviders(<NotificationsPage />);

    await user.click(await screen.findByRole("button", { name: "Preferences" }));
    const bookingPreference = screen.getByRole("checkbox", { name: /Booking updates/ });
    expect(bookingPreference).toBeChecked();
    await user.click(bookingPreference);
    await user.click(screen.getByRole("button", { name: "Save preferences" }));

    await waitFor(() =>
      expect(savedPreferences?.bookingNotificationsEnabled).toBe(false),
    );
    expect(await screen.findByRole("status")).toHaveTextContent("Preferences saved.");
  });

  it("traps dialog focus, closes on Escape, and restores trigger focus", async () => {
    server.use(
      http.get(`${API_BASE_URL}/notifications`, () =>
        HttpResponse.json(notifications),
      ),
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

    renderWithProviders(<NotificationsPage />);

    const preferencesButton = await screen.findByRole("button", {
      name: "Preferences",
    });
    await user.click(preferencesButton);
    expect(await screen.findByRole("dialog", {
      name: "Notification Preferences",
      description: "Choose which in-app updates you want to receive.",
    })).toBeInTheDocument();

    screen.getByRole("button", { name: "Save preferences" }).focus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Close preferences" }))
      .toHaveFocus();

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(preferencesButton).toHaveFocus();
  });
});
