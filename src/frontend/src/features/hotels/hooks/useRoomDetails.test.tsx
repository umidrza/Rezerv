import { renderHook, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import API_BASE_URL from "../../../shared/api/client";
import { createTestHotel, createTestRoom, createTestRoomType } from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { useRoomDetails } from "./useRoomDetails";

describe("useRoomDetails", () => {
  it("loads hotel, room type, and active rooms", async () => {
    const hotel = createTestHotel({ id: "hotel-1" });
    const roomType = createTestRoomType({ id: "room-type-1", hotelId: "hotel-1" });

    server.use(
      http.get(`${API_BASE_URL}/hotels/:hotelId`, () => HttpResponse.json(hotel)),
      http.get(`${API_BASE_URL}/roomtypes/:roomTypeId`, () => HttpResponse.json(roomType)),
      http.get(`${API_BASE_URL}/rooms/roomtype/:roomTypeId`, () =>
        HttpResponse.json([
          createTestRoom({ id: "active", isActive: true }),
          createTestRoom({ id: "inactive", isActive: false }),
        ]),
      ),
    );

    const { result } = renderHook(() =>
      useRoomDetails("hotel-1", "room-type-1"),
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.hotel?.id).toBe("hotel-1");
    expect(result.current.roomType?.id).toBe("room-type-1");
    expect(result.current.rooms.map((room) => room.id)).toEqual(["active"]);
  });
});
