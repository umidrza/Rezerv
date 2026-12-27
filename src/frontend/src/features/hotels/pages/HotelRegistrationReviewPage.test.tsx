import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import API_BASE_URL from "../../../shared/api/client";
import { createTestUser } from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import type { HotelRegistration } from "../types/hotelRegistration";
import HotelRegistrationReviewPage from "./HotelRegistrationReviewPage";

const pendingRegistration: HotelRegistration = {
  id: "registration-pending",
  managerId: "manager-1",
  hotelId: null,
  status: "PendingReview",
  adminNotes: null,
  createdAt: "2036-01-01T12:00:00Z",
  updatedAt: "2036-01-01T12:00:00Z",
  data: {
    name: "Caspian View",
    description: "A waterfront hotel.",
    hotelType: "Hotel",
    starRating: 4,
    contactEmail: "hello@example.com",
    contactPhone: "+994 12 555 0100",
    address: "1 Caspian Road",
    city: "Baku",
    country: "Azerbaijan",
    facilities: ["Wi-Fi"],
    checkInTime: "15:00",
    checkOutTime: "11:00",
    cancellationPolicy: "Flexible",
    houseRules: "",
    imageUrls: [],
  },
};

describe("HotelRegistrationReviewPage", () => {
  it("approves or returns submitted registrations with feedback", async () => {
    const user = userEvent.setup();
    let rejectionBody: { reason: string } | undefined;
    server.use(
      http.get(`${API_BASE_URL}/hotel-registrations/pending`, () =>
        HttpResponse.json([
          pendingRegistration,
          { ...pendingRegistration, id: "registration-rejected", data: {
            ...pendingRegistration.data,
            name: "A second hotel",
          } },
        ]),
      ),
      http.post(`${API_BASE_URL}/hotel-registrations/:id/approve`, () =>
        HttpResponse.json(pendingRegistration),
      ),
      http.post(
        `${API_BASE_URL}/hotel-registrations/:id/reject`,
        async ({ request }) => {
          rejectionBody = await request.json() as { reason: string };
          return HttpResponse.json({
            ...pendingRegistration,
            status: "Rejected",
            adminNotes: rejectionBody.reason,
          });
        },
      ),
    );

    renderWithProviders(<HotelRegistrationReviewPage />, {
      route: "/hotel-registrations",
      user: createTestUser({ roles: ["Admin"] }),
    });

    expect(await screen.findByRole("heading", { name: "Caspian View" }))
      .toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: /Approve/ })[0]);
    await user.click(screen.getByRole("button", { name: "Approve Hotel" }));
    expect(await screen.findByText("Caspian View was approved."))
      .toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Request Changes" }));
    await user.type(
      screen.getByRole("textbox", { name: "Explain what the manager should change" }),
      "Add a clearer exterior photo.",
    );
    await user.click(screen.getByRole("button", { name: "Send Feedback" }));

    expect(await screen.findByText("A second hotel was returned to its manager."))
      .toBeInTheDocument();
    expect(rejectionBody).toEqual({ reason: "Add a clearer exterior photo." });
    expect(screen.getByText("No registrations to review")).toBeInTheDocument();
  });
});
