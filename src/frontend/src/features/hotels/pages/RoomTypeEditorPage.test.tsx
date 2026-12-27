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
  it("creates a room type using the selected hotel's supported profile fields", async () => {
    const hotel = createTestHotel({ name: "The Grand Palace" });
    let submittedData: Record<string, unknown> | undefined;
    server.use(
      http.get(`${API_BASE_URL}/hotels/my-hotels`, () =>
        HttpResponse.json([hotel]),
      ),
      http.post(`${API_BASE_URL}/roomtypes`, async ({ request }) => {
        submittedData = await request.json() as Record<string, unknown>;
        return HttpResponse.json(createTestRoomType({
          hotelId: hotel.id,
          name: "Executive Suite",
          capacity: 4,
          pricePerNight: 420,
        }));
      }),
    );
    const user = userEvent.setup();

    renderWithProviders(
      <Routes>
        <Route path="/room-types/new" element={<RoomTypeEditorPage />} />
      </Routes>,
      {
        route: `/room-types/new?hotelId=${hotel.id}`,
        user: createTestUser({ roles: ["HotelManager"] }),
      },
    );

    await user.type(
      await screen.findByLabelText("Room Type Name"),
      "Executive Suite",
    );
    await user.type(screen.getByLabelText("Description"), "Corner suite");
    await user.clear(screen.getByLabelText("Maximum Guests"));
    await user.type(screen.getByLabelText("Maximum Guests"), "4");
    const nightlyPrice = screen.getByLabelText(/Price Per Night/);
    await user.clear(nightlyPrice);
    await user.type(nightlyPrice, "420");
    await user.click(screen.getByRole("button", { name: "Create Room Type" }));

    await waitFor(() => {
      expect(submittedData).toEqual({
        hotelId: hotel.id,
        name: "Executive Suite",
        description: "Corner suite",
        capacity: 4,
        pricePerNight: 420,
      });
    });
  });
});
