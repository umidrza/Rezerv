import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { StrictMode } from "react";
import { Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import API_BASE_URL from "../../../shared/api/client";
import { createTestHotel, createTestRoomType, createTestUser } from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import RoomTypeWizardPage from "./RoomTypeWizardPage";

describe("RoomTypeWizardPage", () => {
  it("submits all wizard steps as multipart room type data", async () => {
    const hotel = createTestHotel({ name: "The Grand Palace" });
    let submittedData: FormData | undefined;
    server.use(
      http.get(`${API_BASE_URL}/hotels/my-hotels`, () =>
        HttpResponse.json([hotel]),
      ),
      http.post(`${API_BASE_URL}/roomtypes/wizard`, async ({ request }) => {
        submittedData = await request.formData();
        return HttpResponse.json(
          createTestRoomType({ hotelId: hotel.id, name: "Executive King" }),
          { status: 201 },
        );
      }),
    );
    const user = userEvent.setup();

    renderWithProviders(
      <Routes>
        <Route path="/room-types/new" element={<RoomTypeWizardPage />} />
      </Routes>,
      {
        route: `/room-types/new?hotelId=${hotel.id}`,
        user: createTestUser({ roles: ["HotelManager"] }),
      },
    );

    await user.type(await screen.findByLabelText("Room Type Name"), "Executive King");
    await user.type(screen.getByLabelText("Room Size (m²)"), "34");
    await user.clear(screen.getByLabelText("Number of Physical Rooms"));
    await user.type(screen.getByLabelText("Number of Physical Rooms"), "3");
    await user.type(screen.getByLabelText("Room Number Prefix"), "EK");
    await user.click(screen.getByRole("button", { name: /Next Step/ }));
    await user.click(screen.getByRole("button", { name: /Next Step/ }));
    await user.click(screen.getByRole("button", { name: /Next Step/ }));
    await user.click(screen.getByRole("button", { name: /Next Step/ }));
    const price = screen.getByLabelText(/Price Per Night/);
    await user.type(price, "245");
    await user.click(screen.getByRole("button", { name: /Next Step/ }));
    await user.click(screen.getByRole("button", { name: "Create Room Type" }));

    await waitFor(() => {
      expect(submittedData?.get("HotelId")).toBe(hotel.id);
      expect(submittedData?.get("Name")).toBe("Executive King");
      expect(submittedData?.get("RoomSizeSquareMeters")).toBe("34");
      expect(submittedData?.get("NumberOfPhysicalRooms")).toBe("3");
      expect(submittedData?.get("MaximumAdults")).toBe("2");
      expect(submittedData?.get("MaximumChildren")).toBe("0");
      expect(submittedData?.get("RoomNumberPrefix")).toBe("EK");
      expect(submittedData?.get("Beds[0].BedType")).toBe("King");
      expect(submittedData?.get("Beds[0].Quantity")).toBe("1");
      expect(submittedData?.get("PricePerNight")).toBe("245");
    });
  });

  it("creates image preview URLs on selection and revokes them on removal", async () => {
    const hotel = createTestHotel();
    const createObjectURL = vi.fn(() => "blob:room-preview");
    const revokeObjectURL = vi.fn();
    class TestURL extends URL {
      static override createObjectURL = createObjectURL;
      static override revokeObjectURL = revokeObjectURL;
    }
    vi.stubGlobal("URL", TestURL);

    try {
      server.use(
        http.get(`${API_BASE_URL}/hotels/my-hotels`, () =>
          HttpResponse.json([hotel]),
        ),
      );
      const user = userEvent.setup();
      const { unmount } = renderWithProviders(
        <StrictMode>
          <Routes>
            <Route path="/room-types/new" element={<RoomTypeWizardPage />} />
          </Routes>
        </StrictMode>,
        {
          route: `/room-types/new?hotelId=${hotel.id}`,
          user: createTestUser({ roles: ["HotelManager"] }),
        },
      );

      await user.type(await screen.findByLabelText("Room Type Name"), "Preview Suite");
      await user.type(screen.getByLabelText("Room Size (m²)"), "34");
      await user.type(screen.getByLabelText("Room Number Prefix"), "PS");
      expect(createObjectURL).not.toHaveBeenCalled();

      await user.click(screen.getByRole("button", { name: /Next Step/ }));
      await user.click(screen.getByRole("button", { name: /Next Step/ }));
      await user.click(screen.getByRole("button", { name: /Next Step/ }));
      const image = new File(["image"], "room.png", { type: "image/png" });
      await user.upload(screen.getByLabelText("Choose room images"), image);

      expect(createObjectURL).toHaveBeenCalledTimes(1);
      expect(createObjectURL).toHaveBeenCalledWith(image);
      await user.click(screen.getByRole("button", { name: "Remove room.png" }));
      expect(revokeObjectURL).toHaveBeenCalledWith("blob:room-preview");
      expect(revokeObjectURL).toHaveBeenCalledTimes(1);

      unmount();
      expect(revokeObjectURL).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
