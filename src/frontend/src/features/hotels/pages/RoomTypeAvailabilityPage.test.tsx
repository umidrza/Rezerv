import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import API_BASE_URL from "../../../shared/api/client";
import {
  createTestHotel,
  createTestRoomType,
  createTestUser,
} from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import RoomTypeAvailabilityPage from "./RoomTypeAvailabilityPage";

function localDateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

describe("RoomTypeAvailabilityPage", () => {
  it("loads room inventory and sends update and block actions for the selected date", async () => {
    const hotel = createTestHotel();
    const roomType = createTestRoomType({
      hotelId: hotel.id,
      name: "Standard",
      activeRoomCount: 5,
    });
    const today = new Date();
    const date = localDateKey(today);
    const day = {
      date,
      totalInventory: 5,
      reservedInventory: 1,
      availableInventory: 2,
      isBlocked: false,
    };
    const daysInMonth = new Date(
      today.getFullYear(),
      today.getMonth() + 1,
      0,
    ).getDate();
    let updateBody: unknown;
    let blockBody: unknown;

    server.use(
      http.get(`${API_BASE_URL}/hotels/my-hotels`, () =>
        HttpResponse.json([hotel]),
      ),
      http.get(`${API_BASE_URL}/roomtypes/hotel/${hotel.id}`, () =>
        HttpResponse.json([roomType]),
      ),
      http.get(
        `${API_BASE_URL}/roomtypes/${roomType.id}/availability`,
        () =>
          HttpResponse.json({
            roomTypeId: roomType.id,
            roomTypeName: roomType.name,
            physicalRoomCount: 5,
            days: Array.from({ length: daysInMonth }, (_, index) => {
              const dayNumber = index + 1;
              const month = String(today.getMonth() + 1).padStart(2, "0");
              const dayOfMonth = String(dayNumber).padStart(2, "0");
              return day.date.endsWith(`-${dayOfMonth}`)
                ? day
                : {
                    ...day,
                    date: `${today.getFullYear()}-${month}-${dayOfMonth}`,
                    reservedInventory: 0,
                    availableInventory: 5,
                  };
            }),
          }),
      ),
      http.put(
        `${API_BASE_URL}/roomtypes/${roomType.id}/availability`,
        async ({ request }) => {
          updateBody = await request.json();
          return HttpResponse.json(day);
        },
      ),
      http.post(
        `${API_BASE_URL}/roomtypes/${roomType.id}/availability/block`,
        async ({ request }) => {
          blockBody = await request.json();
          return HttpResponse.json({ ...day, availableInventory: 0, isBlocked: true });
        },
      ),
    );
    const user = userEvent.setup();

    renderWithProviders(<RoomTypeAvailabilityPage />, {
      user: createTestUser({ roles: ["HotelManager"] }),
    });

    expect(await screen.findByRole("heading", { name: "Room Availability" }))
      .toBeInTheDocument();
    expect(await screen.findByRole("heading", {
      name: new Intl.DateTimeFormat("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(new Date(`${date}T12:00:00`)),
    })).toBeInTheDocument();
    const dateButton = screen.getByRole("button", {
      name: new RegExp(`${date}:`),
    });
    expect(dateButton).toHaveTextContent("2 available");
    expect(dateButton).not.toHaveTextContent("Available");
    expect(await screen.findByText("Reservations")).toBeInTheDocument();
    expect(screen.getByLabelText("Available units")).toHaveValue(2);
    await user.click(screen.getByRole("button", { name: "Update Availability" }));

    await waitFor(() => {
      expect(updateBody).toEqual({ date, availableInventory: 2 });
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Availability updated.",
    );

    await user.click(screen.getByRole("button", { name: "Block Remaining Units" }));
    await waitFor(() => {
      expect(blockBody).toEqual({ date });
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Remaining units blocked for this date.",
    );
  });
});
