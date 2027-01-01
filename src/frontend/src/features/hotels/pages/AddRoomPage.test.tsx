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

  it("resumes a bulk range after failure without recreating confirmed rooms", async () => {
    const roomType = createTestRoomType({
      id: "room-type-1",
      name: "Executive Suite",
    });
    const submittedRoomNumbers: string[] = [];
    let shouldFailSecondRoom = true;

    server.use(
      http.get(`${API_BASE_URL}/roomtypes/:roomTypeId`, () =>
        HttpResponse.json(roomType),
      ),
      http.get(`${API_BASE_URL}/rooms/roomtype/:roomTypeId`, () =>
        HttpResponse.json([]),
      ),
      http.post(`${API_BASE_URL}/rooms`, async ({ request }) => {
        const body = await request.json() as { roomNumber: string };
        submittedRoomNumbers.push(body.roomNumber);
        if (body.roomNumber === "802" && shouldFailSecondRoom) {
          shouldFailSecondRoom = false;
          return HttpResponse.json({ message: "Temporary failure" }, { status: 500 });
        }
        return HttpResponse.json(createTestRoom({ roomNumber: body.roomNumber }));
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

    await user.click(await screen.findByRole("button", { name: "Bulk Range" }));
    await user.type(screen.getByLabelText("First Room Number"), "801");
    await user.type(screen.getByLabelText("Last Room Number"), "803");
    await user.click(screen.getByRole("button", { name: "Create Rooms" }));

    expect(await screen.findByRole("alert"))
      .toHaveTextContent("Created 1 of 3 rooms. Room 802 failed");
    await user.click(screen.getByRole("button", { name: "Create Rooms" }));

    expect(await screen.findByText("Room management")).toBeInTheDocument();
    expect(submittedRoomNumbers).toEqual(["801", "802", "802", "803"]);
  });

  it("resumes a partially created bulk range after a page reload", async () => {
    const roomTypeId = "room-type-persisted";
    const storageKey = `rezerv:add-room-bulk-progress:${roomTypeId}`;
    window.sessionStorage.removeItem(storageKey);

    try {
      const roomType = createTestRoomType({
        id: roomTypeId,
        name: "Executive Suite",
      });
      const existingRooms: ReturnType<typeof createTestRoom>[] = [];
      const submittedRoomNumbers: string[] = [];
      let shouldFailSecondRoom = true;

      server.use(
        http.get(`${API_BASE_URL}/roomtypes/:roomTypeId`, () =>
          HttpResponse.json(roomType),
        ),
        http.get(`${API_BASE_URL}/rooms/roomtype/:roomTypeId`, () =>
          HttpResponse.json(existingRooms),
        ),
        http.post(`${API_BASE_URL}/rooms`, async ({ request }) => {
          const body = await request.json() as { roomNumber: string };
          submittedRoomNumbers.push(body.roomNumber);
          if (body.roomNumber === "802" && shouldFailSecondRoom) {
            shouldFailSecondRoom = false;
            return HttpResponse.json(
              { message: "Temporary failure" },
              { status: 500 },
            );
          }
          const createdRoom = createTestRoom({
            roomTypeId,
            roomNumber: body.roomNumber,
          });
          existingRooms.push(createdRoom);
          return HttpResponse.json(createdRoom);
        }),
      );

      const user = userEvent.setup();
      const renderPage = () =>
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
            route: `/room-types/${roomTypeId}/rooms/new`,
            user: createTestUser({ roles: ["HotelManager"] }),
          },
        );

      const firstPage = renderPage();
      await user.click(await screen.findByRole("button", { name: "Bulk Range" }));
      await user.type(screen.getByLabelText("First Room Number"), "801");
      await user.type(screen.getByLabelText("Last Room Number"), "803");
      await user.click(screen.getByRole("button", { name: "Create Rooms" }));
      expect(await screen.findByRole("alert"))
        .toHaveTextContent("Created 1 of 3 rooms. Room 802 failed");
      firstPage.unmount();

      renderPage();
      await user.click(await screen.findByRole("button", { name: "Bulk Range" }));
      await user.type(screen.getByLabelText("First Room Number"), "801");
      await user.type(screen.getByLabelText("Last Room Number"), "803");
      await user.click(screen.getByRole("button", { name: "Create Rooms" }));

      expect(await screen.findByText("Room management")).toBeInTheDocument();
      expect(submittedRoomNumbers).toEqual(["801", "802", "802", "803"]);
    } finally {
      window.sessionStorage.removeItem(storageKey);
    }
  });

  it("rejects bulk ranges containing more than 100 rooms", async () => {
    const roomType = createTestRoomType({ id: "room-type-1" });
    let createCount = 0;
    server.use(
      http.get(`${API_BASE_URL}/roomtypes/:roomTypeId`, () =>
        HttpResponse.json(roomType),
      ),
      http.get(`${API_BASE_URL}/rooms/roomtype/:roomTypeId`, () =>
        HttpResponse.json([]),
      ),
      http.post(`${API_BASE_URL}/rooms`, () => {
        createCount += 1;
        return HttpResponse.json(createTestRoom());
      }),
    );

    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route
          path="/room-types/:roomTypeId/rooms/new"
          element={<AddRoomPage />}
        />
      </Routes>,
      {
        route: "/room-types/room-type-1/rooms/new",
        user: createTestUser({ roles: ["HotelManager"] }),
      },
    );

    await user.click(await screen.findByRole("button", { name: "Bulk Range" }));
    await user.type(screen.getByLabelText("First Room Number"), "800");
    await user.type(screen.getByLabelText("Last Room Number"), "900");
    await user.click(screen.getByRole("button", { name: "Create Rooms" }));

    expect(await screen.findByText("Create at most 100 rooms at once."))
      .toBeInTheDocument();
    expect(createCount).toBe(0);
  });
});
