import { screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { Route, Routes } from "react-router";
import { describe, expect, it } from "vitest";

import API_BASE_URL from "../../../shared/api/client";
import { createTestHotel, createTestRoom, createTestRoomType } from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import RoomDetailsPage from "./RoomDetailsPage";

describe("RoomDetailsPage", () => {
    it("shows room type details and links back to the hotel", async () => {
        const hotel = createTestHotel({ id: "hotel-1", name: "Harbor Hotel" });
        const roomType = createTestRoomType({
            id: "room-type-1",
            hotelId: hotel.id,
            name: "Ocean Suite",
            description: "A spacious suite.",
        });

        server.use(
            http.get(`${API_BASE_URL}/hotels/:hotelId`, () => HttpResponse.json(hotel)),
            http.get(`${API_BASE_URL}/roomtypes/:roomTypeId`, () => HttpResponse.json(roomType)),
            http.get(`${API_BASE_URL}/rooms/roomtype/:roomTypeId`, () =>
                HttpResponse.json([createTestRoom({ id: "room-1", roomTypeId: roomType.id, roomNumber: "204" })])
            ),
        );

        renderWithProviders(
            <Routes>
                <Route path="/hotels/:hotelId/rooms/:roomTypeId" element={<RoomDetailsPage />} />
            </Routes>,
            { route: `/hotels/${hotel.id}/rooms/${roomType.id}` }
        );

        expect(await screen.findByRole("heading", { name: "Ocean Suite" })).toBeInTheDocument();
        expect(screen.getByText("A spacious suite.")).toBeInTheDocument();
        expect(screen.getAllByRole("link", { name: "Harbor Hotel" })
            .every(link => link.getAttribute("href") === `/hotels/${hotel.id}`)).toBe(true);
    });
});
