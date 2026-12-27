import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import API_BASE_URL from "../../../shared/api/client";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import type {
  UpdatePersonalInformationRequest,
  UpdateStayPreferencesRequest,
  UserProfile,
} from "../types/profile";
import MyProfilePage from "./MyProfilePage";

describe("MyProfilePage", () => {
  it("shows personal detail and preference errors in red", async () => {
    const profile: UserProfile = {
      firstName: "Alex",
      lastName: "Vance",
      email: "alex@example.com",
      phoneNumber: null,
      dateOfBirth: null,
      countryOrRegion: null,
      preferredBedType: null,
      floorPreference: null,
      specialRequests: null,
    };
    server.use(
      http.get(`${API_BASE_URL}/profile`, () => HttpResponse.json(profile)),
      http.put(`${API_BASE_URL}/profile/personal-information`, () =>
        HttpResponse.json({ detail: "Profile update failed." }, { status: 500 }),
      ),
      http.put(`${API_BASE_URL}/profile/stay-preferences`, () =>
        HttpResponse.json({ detail: "Preference update failed." }, { status: 500 }),
      ),
    );
    const user = userEvent.setup();

    renderWithProviders(<MyProfilePage />);
    await screen.findByLabelText("First Name");

    await user.click(screen.getByRole("button", { name: "Save Personal Details" }));
    await screen.findByText("Profile update failed.");
    await user.click(screen.getByRole("button", { name: "Save Preferences" }));

    const errors = await screen.findAllByRole("alert");
    expect(errors).toHaveLength(2);
    expect(errors.every((error) => error.classList.contains("text-red-600"))).toBe(true);
  });

  it("loads and saves profile details and stay preferences", async () => {
    let profile: UserProfile = {
      firstName: "Alex",
      lastName: "Vance",
      email: "alex@example.com",
      phoneNumber: "+994501112233",
      dateOfBirth: "1992-06-14",
      countryOrRegion: "Azerbaijan",
      preferredBedType: "King Bed",
      floorPreference: "High floor",
      specialRequests: "",
    };

    server.use(
      http.get(`${API_BASE_URL}/profile`, () => HttpResponse.json(profile)),
      http.put(`${API_BASE_URL}/profile/personal-information`, async ({ request }) => {
        const values = await request.json() as UpdatePersonalInformationRequest;
        profile = { ...profile, ...values };
        return HttpResponse.json(profile);
      }),
      http.put(`${API_BASE_URL}/profile/stay-preferences`, async ({ request }) => {
        const values = await request.json() as UpdateStayPreferencesRequest;
        profile = { ...profile, ...values };
        return HttpResponse.json(profile);
      }),
    );
    const user = userEvent.setup();

    renderWithProviders(<MyProfilePage />);

    const firstName = await screen.findByLabelText("First Name");
    expect(firstName).toHaveValue("Alex");
    expect(screen.getByDisplayValue("alex@example.com")).toHaveAttribute("readonly");

    await user.clear(firstName);
    await user.type(firstName, "Alexandra");
    await user.click(screen.getByRole("button", { name: "Save Personal Details" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Personal details saved.");
    expect(profile.firstName).toBe("Alexandra");

    await user.selectOptions(screen.getByLabelText("Preferred Bed Type"), "Queen Bed");
    await user.click(screen.getByRole("button", { name: "Save Preferences" }));
    expect(await screen.findByText("Stay preferences saved.")).toHaveAttribute("role", "status");
    expect(profile.preferredBedType).toBe("Queen Bed");
  });
});
