import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";

import API_BASE_URL from "../../../shared/api/client";
import { server } from "../../../test/mocks/server";
import { getMyBookings } from "./bookingService";

describe("booking API response contracts", () => {
  it("rejects a booking list with an invalid item shape", async () => {
    server.use(
      http.get(`${API_BASE_URL}/bookings/my-bookings`, () =>
        HttpResponse.json([{ id: "booking-1", hotelId: 7 }]),
      ),
    );

    await expect(getMyBookings()).rejects.toMatchObject({
      name: "ApiError",
      status: 502,
      message: "The server returned an invalid response for /bookings/my-bookings.",
    });
  });
});
