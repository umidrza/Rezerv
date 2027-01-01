import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";

import API_BASE_URL from "../../../shared/api/client";
import { routes } from "../../../shared/routing/routes";
import { createTestBooking, createTestUser } from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import { toInputDate } from "../../bookings/utils/bookingUtils";
import HelpSupportPage from "./HelpSupportPage";

describe("HelpSupportPage", () => {
  it("searches help topics and questions using popular searches", async () => {
    const user = userEvent.setup();

    renderWithProviders(<HelpSupportPage />, { route: routes.support });

    expect(
      screen.getByText("Sign in to view your reservations"),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Refund status" }),
    );

    expect(
      screen.getByRole("button", {
        name: "When will my cancellation refund arrive?",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Search help articles, booking details, or policies"),
    ).toHaveValue("Refund status");
  });

  it("uses theme surfaces for empty search results", async () => {
    const user = userEvent.setup();

    renderWithProviders(<HelpSupportPage />, { route: routes.support });

    await user.type(
    screen.getByLabelText("Search help articles, booking details, or policies"),
    "no matching result",
    );

    expect(screen.getByText(/No topics match/)).toHaveClass("bg-card", "text-foreground");
    expect(screen.getByText(/No answers match/)).toHaveClass("bg-card", "text-foreground");
  });

  it("loads an authenticated upcoming booking and pre-fills its support request", async () => {
    const checkIn = toInputDate(new Date(Date.now() + 14 * 24 * 60 * 60 * 1000));
    const checkOut = toInputDate(new Date(Date.now() + 16 * 24 * 60 * 60 * 1000));
    server.use(
      http.get(`${API_BASE_URL}/bookings/my-bookings`, () =>
        HttpResponse.json([
          createTestBooking({
            id: "booking-upcoming",
            hotelName: "Harbor Hotel",
            checkIn,
            checkOut,
          }),
        ]),
      ),
    );
    const user = userEvent.setup();

    renderWithProviders(<HelpSupportPage />, {
      route: routes.support,
      user: createTestUser(),
    });

    expect(
      await screen.findByRole("heading", { name: "Harbor Hotel — Standard" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Manage Booking" }),
    ).toHaveAttribute("href", "/bookings/booking-upcoming");

    await user.click(
      screen.getByRole("button", { name: "Request Early Check-in" }),
    );

    expect(
      screen.getByLabelText("Topic"),
    ).toHaveValue("Early Check-in Request");
    expect(screen.getByLabelText("Reservation"))
      .toHaveValue("booking-upcoming");
    expect(screen.getByText("Request details will include your account email:"))
      .toBeInTheDocument();
  });
});
