import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { Route, Routes } from "react-router";
import { describe, expect, it } from "vitest";
import API_BASE_URL from "../../../shared/api/client";
import { createTestHotel, createTestRoomType, createTestUser } from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import RoomTypeEditorPage from "./RoomTypeEditorPage";

describe("RoomTypeEditorPage", () => {
  it("updates an existing room type through its edit route", async () => {
    const hotel = createTestHotel({ id: "hotel-1", name: "The Grand Palace" });
    const roomType = createTestRoomType({
      id: "room-type-1",
      hotelId: hotel.id,
      name: "Standard",
      description: "Standard room.",
      capacity: 2,
      pricePerNight: 120,
    });
    let submittedData: Record<string, unknown> | undefined;
    server.use(
      http.get(`${API_BASE_URL}/hotels/my-hotels`, () =>
        HttpResponse.json([hotel]),
      ),
      http.get(`${API_BASE_URL}/roomtypes/${roomType.id}`, () =>
        HttpResponse.json(roomType),
      ),
      http.put(`${API_BASE_URL}/roomtypes/${roomType.id}`, async ({ request }) => {
        submittedData = await request.json() as Record<string, unknown>;
        return HttpResponse.json({ ...roomType, name: "Executive Suite" });
      }),
    );
    const user = userEvent.setup();

    renderWithProviders(
      <Routes>
        <Route
          path="/room-types/:roomTypeId/edit"
          element={<RoomTypeEditorPage />}
        />
      </Routes>,
      {
        route: `/room-types/${roomType.id}/edit`,
        user: createTestUser({ roles: ["HotelManager"] }),
      },
    );

    const nameField = await screen.findByLabelText("Room Type Name");
    expect(nameField).toHaveValue("Standard");
    await user.clear(nameField);
    await user.type(nameField, "Executive Suite");
    await user.click(
      screen.getByRole("link", { name: /Beds & Occupancy/ }),
    );
    await user.click(
      await screen.findByRole("button", { name: "Add Bed Configuration" }),
    );
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    await waitFor(() => {
      expect(submittedData).toEqual({
        name: "Executive Suite",
        description: "Standard room.",
        capacity: 2,
        pricePerNight: 120,
        maximumChildren: 0,
        beds: [{ bedType: "Queen", quantity: 1 }],
      });
    });
  });
});
