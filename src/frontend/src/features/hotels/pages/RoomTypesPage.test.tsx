import { screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import API_BASE_URL from "../../../shared/api/client";
import { createTestHotel, createTestRoomType, createTestUser } from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import RoomTypesPage from "./RoomTypesPage";

describe("RoomTypesPage", () => {
  it("shows room inventory and links to edit, pricing, availability, and physical rooms", async () => {
    const hotel = createTestHotel({ name: "The Grand Palace" });
    const roomType = createTestRoomType({
      name: "Executive Suite",
      physicalRoomCount: 8,
      activeRoomCount: 8,
    });
    server.use(
      http.get(`${API_BASE_URL}/hotels/my-hotels`, () =>
        HttpResponse.json([hotel]),
      ),
      http.get(`${API_BASE_URL}/roomtypes/hotel/${hotel.id}`, () =>
        HttpResponse.json([roomType]),
      ),
    );

    renderWithProviders(<RoomTypesPage />, {
      user: createTestUser({ roles: ["HotelManager"] }),
    });

    expect(await screen.findByRole("heading", { name: "Room Types" }))
      .toBeInTheDocument();
    expect(await screen.findByText(/at The Grand Palace/)).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Executive Suite" }))
      .toBeInTheDocument();
    const inventorySummary = screen.getByText(
      (_, element) =>
        element?.tagName === "P" &&
        /Max\s+2/.test(element.textContent ?? ""),
    );
    expect(inventorySummary).toHaveTextContent("8 physical rooms");
    expect(screen.getByRole("link", { name: "Edit" }))
      .toHaveAttribute("href", "/room-types/room-type-1/edit");
    expect(screen.getByRole("link", { name: "Availability" }))
      .toHaveAttribute("href", "/room-types/room-type-1/availability?hotelId=hotel-1");
    expect(screen.getByRole("link", { name: "Rooms" }))
      .toHaveAttribute("href", "/room-types/room-type-1/rooms");
    expect(screen.getByRole("link", { name: "Pricing" }))
      .toHaveAttribute("href", "/room-types/room-type-1/edit?focus=price");
  });
});
