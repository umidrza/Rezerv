import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { Route, Routes } from "react-router";
import { describe, expect, it } from "vitest";
import API_BASE_URL from "../../../shared/api/client";
import { createTestUser } from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import type {
  HotelRegistration,
  HotelRegistrationData,
} from "../types/hotelRegistration";
import NewHotelRegistrationPage from "./NewHotelRegistrationPage";

function createRegistration(
  data: HotelRegistrationData,
  status: HotelRegistration["status"] = "Draft",
): HotelRegistration {
  return {
    id: "registration-1",
    managerId: "manager-1",
    hotelId: null,
    status,
    adminNotes: null,
    createdAt: "2036-01-01T12:00:00Z",
    updatedAt: "2036-01-01T12:00:00Z",
    data,
  };
}

describe("NewHotelRegistrationPage", () => {
  it("saves each wizard step and submits a completed registration for review", async () => {
    const user = userEvent.setup();
    const submittedData: HotelRegistrationData[] = [];
    server.use(
      http.post(`${API_BASE_URL}/hotel-registrations/drafts`, async ({ request }) => {
        const body = await request.json() as { data: HotelRegistrationData };
        submittedData.push(body.data);
        return HttpResponse.json(createRegistration(body.data), { status: 201 });
      }),
      http.get(`${API_BASE_URL}/hotel-registrations/mine/:id`, () =>
        HttpResponse.json(createRegistration(submittedData.at(-1)!)),
      ),
      http.post(`${API_BASE_URL}/hotel-registrations/:id/images`, () =>
        HttpResponse.json({
          imageUrl: "/uploads/hotels/0123456789abcdef0123456789abcdef.png",
        }),
      ),
      http.put(`${API_BASE_URL}/hotel-registrations/:id/draft`, async ({ request }) => {
        const body = await request.json() as { data: HotelRegistrationData };
        submittedData.push(body.data);
        return HttpResponse.json(createRegistration(body.data));
      }),
      http.post(`${API_BASE_URL}/hotel-registrations/:id/submit`, () =>
        HttpResponse.json(
          createRegistration(submittedData.at(-1)!, "PendingReview"),
        ),
      ),
    );

    renderWithProviders(
      <Routes>
        <Route path="/my-hotels/new" element={<NewHotelRegistrationPage />} />
        <Route path="/my-hotels" element={<p>Registration sent to My Hotels</p>} />
      </Routes>,
      {
        route: "/my-hotels/new",
        user: createTestUser({ roles: ["HotelManager"] }),
      },
    );

    await user.type(screen.getByRole("textbox", { name: "Hotel Name" }), "Baku Pearl");
    await user.selectOptions(screen.getByRole("combobox", { name: "Hotel Type" }), "Luxury Resort");
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Star Classification" }),
      "5",
    );
    await user.type(
      screen.getByRole("textbox", { name: "Contact Email" }),
      "reservations@example.com",
    );
    await user.type(screen.getByRole("textbox", { name: "Contact Phone" }), "+994124048800");
    await user.click(screen.getByRole("button", { name: "Next Step" }));
    expect(await screen.findByRole("heading", { name: "Step 2: Location Details" }))
      .toBeInTheDocument();

    await user.type(screen.getByRole("textbox", { name: "Street Address" }), "1 Caspian Avenue");
    await user.type(screen.getByRole("textbox", { name: "City" }), "Baku");
    await user.type(screen.getByRole("textbox", { name: "Country" }), "Azerbaijan");
    await user.click(screen.getByRole("button", { name: "Next Step" }));
    expect(await screen.findByRole("heading", { name: "Step 3: Facilities" }))
      .toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Wi-Fi" }));
    await user.click(screen.getByRole("button", { name: "Next Step" }));

    await user.type(screen.getByLabelText("Check-in Time"), "15:00");
    await user.type(screen.getByLabelText("Check-out Time"), "11:00");
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Cancellation Policy" }),
      "Flexible",
    );
    await user.click(screen.getByRole("button", { name: "Next Step" }));

    await user.type(
      screen.getByRole("textbox", { name: "Or add an image URL" }),
      "https://images.example/hotel.jpg",
    );
    await user.click(screen.getByRole("button", { name: "Add Image" }));
    await user.upload(
      screen.getByLabelText("Upload from device"),
      new File(["image-data"], "hotel.png", { type: "image/png" }),
    );
    expect(await screen.findByText("1 image uploaded.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next Step" }));
    expect(await screen.findByRole("heading", { name: "Step 6: Review & Submit" }))
      .toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Submit for Review" }));

    expect(await screen.findByText("Registration sent to My Hotels"))
      .toBeInTheDocument();
    await waitFor(() => expect(submittedData.at(-1)).toMatchObject({
      name: "Baku Pearl",
      hotelType: "Luxury Resort",
      starRating: 5,
      contactEmail: "reservations@example.com",
      city: "Baku",
      facilities: ["Wi-Fi"],
      checkInTime: "15:00",
      imageUrls: [
        "https://images.example/hotel.jpg",
        "/uploads/hotels/0123456789abcdef0123456789abcdef.png",
      ],
    }));
    expect(submittedData.length).toBeGreaterThanOrEqual(5);
  }, 10000);

  it("does not advance or create a draft while required step-one fields are empty", async () => {
    const user = userEvent.setup();
    let createCount = 0;
    server.use(
      http.post(`${API_BASE_URL}/hotel-registrations/drafts`, () => {
        createCount += 1;
        return HttpResponse.json({});
      }),
    );

    renderWithProviders(<NewHotelRegistrationPage />, {
      route: "/my-hotels/new",
      user: createTestUser({ roles: ["HotelManager"] }),
    });

    const nameInput = screen.getByRole("textbox", { name: "Hotel Name" });
    await user.click(screen.getByRole("button", { name: "Next Step" }));

    expect(nameInput).toBeInvalid();
    expect(screen.getByRole("heading", { name: "Step 1: Basic Information" }))
      .toBeInTheDocument();
    expect(createCount).toBe(0);
  });
});
