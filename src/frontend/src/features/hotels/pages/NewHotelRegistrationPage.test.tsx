import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, delay, http } from "msw";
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
    let draftLoadCount = 0;
    server.use(
      http.post(`${API_BASE_URL}/hotel-registrations/drafts`, async ({ request }) => {
        const body = await request.json() as { data: HotelRegistrationData };
        submittedData.push(body.data);
        return HttpResponse.json(createRegistration(body.data), { status: 201 });
      }),
      http.get(`${API_BASE_URL}/hotel-registrations/mine/:id`, () => {
        draftLoadCount += 1;
        return HttpResponse.json(createRegistration(submittedData.at(-1)!));
      }),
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
    expect(draftLoadCount).toBe(0);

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

  it("loads an existing draft opened directly by its URL", async () => {
    const registrationData: HotelRegistrationData = {
      name: "Saved Hotel",
      description: null,
      hotelType: "Hotel",
      starRating: 4,
      contactEmail: "saved@example.com",
      contactPhone: "+994124048800",
      address: null,
      city: null,
      country: null,
      facilities: [],
      checkInTime: null,
      checkOutTime: null,
      cancellationPolicy: null,
      houseRules: null,
      imageUrls: [],
    };
    server.use(
      http.get(`${API_BASE_URL}/hotel-registrations/mine/:id`, ({ params }) =>
        HttpResponse.json({
          ...createRegistration(registrationData),
          id: String(params.id),
        }),
      ),
    );

    renderWithProviders(<NewHotelRegistrationPage />, {
      route: "/my-hotels/new?draftId=existing-draft",
      user: createTestUser({ roles: ["HotelManager"] }),
    });

    expect(await screen.findByRole("textbox", { name: "Hotel Name" }))
      .toHaveValue("Saved Hotel");
  });

  it("preserves edits while a stale draft response is delayed after creation", async () => {
    const user = userEvent.setup();
    let draftLoadCount = 0;
    const staleData: HotelRegistrationData = {
      name: "Stale Hotel",
      description: null,
      hotelType: "Hotel",
      starRating: 3,
      contactEmail: "stale@example.com",
      contactPhone: "+994124048800",
      address: null,
      city: null,
      country: null,
      facilities: [],
      checkInTime: null,
      checkOutTime: null,
      cancellationPolicy: null,
      houseRules: null,
      imageUrls: [],
    };
    server.use(
      http.post(`${API_BASE_URL}/hotel-registrations/drafts`, async ({ request }) => {
        const body = await request.json() as { data: HotelRegistrationData };
        return HttpResponse.json(createRegistration(body.data), { status: 201 });
      }),
      http.get(`${API_BASE_URL}/hotel-registrations/mine/:id`, async () => {
        draftLoadCount += 1;
        await delay(100);
        return HttpResponse.json(createRegistration(staleData));
      }),
    );

    renderWithProviders(<NewHotelRegistrationPage />, {
      route: "/my-hotels/new",
      user: createTestUser({ roles: ["HotelManager"] }),
    });

    await user.type(screen.getByRole("textbox", { name: "Hotel Name" }), "New Hotel");
    await user.selectOptions(screen.getByRole("combobox", { name: "Hotel Type" }), "Hotel");
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Star Classification" }),
      "4",
    );
    await user.type(
      screen.getByRole("textbox", { name: "Contact Email" }),
      "new@example.com",
    );
    await user.type(screen.getByRole("textbox", { name: "Contact Phone" }), "+994124048800");
    await user.click(screen.getByRole("button", { name: "Next Step" }));

    const cityInput = await screen.findByRole("textbox", { name: "City" });
    await user.type(cityInput, "Baku");
    await new Promise((resolve) => setTimeout(resolve, 150));

    expect(draftLoadCount).toBe(0);
    expect(cityInput).toHaveValue("Baku");
    await user.click(screen.getByRole("button", { name: "Previous" }));
    expect(screen.getByRole("textbox", { name: "Hotel Name" }))
      .toHaveValue("New Hotel");
  });

  it("keeps a registration under review read-only", async () => {
    const registrationData: HotelRegistrationData = {
      name: "Submitted Hotel",
      description: null,
      hotelType: "Hotel",
      starRating: 4,
      contactEmail: "submitted@example.com",
      contactPhone: "+994124048800",
      address: null,
      city: null,
      country: null,
      facilities: [],
      checkInTime: null,
      checkOutTime: null,
      cancellationPolicy: null,
      houseRules: null,
      imageUrls: [],
    };
    server.use(
      http.get(`${API_BASE_URL}/hotel-registrations/mine/:id`, () =>
        HttpResponse.json(
          createRegistration(registrationData, "PendingReview"),
        ),
      ),
    );

    renderWithProviders(<NewHotelRegistrationPage />, {
      route: "/my-hotels/new?draftId=submitted-draft",
      user: createTestUser({ roles: ["HotelManager"] }),
    });

    expect(await screen.findByText("This registration is no longer editable."))
      .toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Hotel Name" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Save as Draft" }))
      .not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Submit for Review" }))
      .not.toBeInTheDocument();
  });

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
