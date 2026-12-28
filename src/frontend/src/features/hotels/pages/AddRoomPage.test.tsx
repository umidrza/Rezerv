import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { Route, Routes } from "react-router";
import { describe, expect, it } from "vitest";

import API_BASE_URL from "../../../shared/api/client";
import {
  createTestRoom,
  createTestRoomType,
  createTestUser,
} from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import AddRoomPage from "./AddRoomPage";

describe("AddRoomPage", () => {
  it("creates a single room using the room number and floor", async () => {
    const roomType = createTestRoomType({
      id: "room-type-1",
      name: "Executive Suite",
    });
    let submittedData: Record<string, unknown> | undefined;

    server.use(
      http.get(`${API_BASE_URL}/roomtypes/:roomTypeId`, () =>
        HttpResponse.json(roomType),
      ),
      http.get(`${API_BASE_URL}/rooms/roomtype/:roomTypeId`, () =>
        HttpResponse.json([]),
      ),
      http.post(`${API_BASE_URL}/rooms`, async ({ request }) => {
        submittedData = await request.json() as Record<string, unknown>;
        return HttpResponse.json(createTestRoom({
          roomNumber: "809",
          floor: 8,
        }));
      }),
    );

    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route
          path="/room-types/:roomTypeId/rooms/new"
          element={<AddRoomPage />}
        />
        <Route
          path="/room-types/:roomTypeId/rooms"
          element={<p>Room management</p>}
        />
      </Routes>,
      {
        route: "/room-types/room-type-1/rooms/new",
        user: createTestUser({ roles: ["HotelManager"] }),
      },
    );

    await user.type(await screen.findByLabelText("Room Number / Code"), "809");
    await user.clear(screen.getByLabelText("Floor"));
    await user.type(screen.getByLabelText("Floor"), "8");
    await user.click(screen.getByRole("button", { name: "Create Room" }));

    await waitFor(() => {
      expect(submittedData).toEqual({
        roomTypeId: "room-type-1",
        roomNumber: "809",
        floor: 8,
      });
    });
  });
});
