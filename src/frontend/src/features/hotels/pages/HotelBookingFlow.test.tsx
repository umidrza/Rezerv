import { screen } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { Route, Routes } from "react-router";
import { describe, expect, it } from "vitest";

import API_BASE_URL from "../../../shared/api/client";
import { createTestHotel, createTestRoom, createTestRoomType } from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import HotelDetailsPage from "./HotelDetailsPage";

const hotel = createTestHotel({ id: "booking-hotel", name: "Booking Hotel" });
const roomType = createTestRoomType({ id: "booking-room-type", hotelId: hotel.id, name: "Standard Room" });

function configureHotelApi() {
    server.use(
        http.get(`${API_BASE_URL}/hotels/:hotelId`, () => HttpResponse.json(hotel)),
        http.get(`${API_BASE_URL}/roomtypes/hotel/:hotelId`, () => HttpResponse.json([roomType])),
        http.get(`${API_BASE_URL}/rooms/roomtype/:roomTypeId`, () =>
            HttpResponse.json([createTestRoom({ id: "booking-room", roomTypeId: roomType.id, roomNumber: "305" })])
        ),
        http.get(`${API_BASE_URL}/hotel-images/hotel/:hotelId`, () => HttpResponse.json([])),
        http.get(`${API_BASE_URL}/hotels/:hotelId/reviews`, () => HttpResponse.json([])),
        http.get(`${API_BASE_URL}/hotels/:hotelId/reviews/eligibility`, () => HttpResponse.json(false)),
    );
}

describe("hotel room discovery", () => {
    it("shows checkout cancellation status on the hotel page", async () => {
        configureHotelApi();
        renderWithProviders(
            <Routes><Route path="/hotels/:id" element={<HotelDetailsPage />} /></Routes>,
            { route: `/hotels/${hotel.id}?payment=cancelled&bookingId=cancelled-booking` }
        );

        expect(await screen.findByText(/Checkout was cancelled/)).toBeInTheDocument();
    });

    it("links each room type to the dedicated room details page", async () => {
        configureHotelApi();
        renderWithProviders(
            <Routes><Route path="/hotels/:id" element={<HotelDetailsPage />} /></Routes>,
            { route: `/hotels/${hotel.id}` }
        );

        expect(await screen.findByRole("link", { name: "View Room Details" }))
            .toHaveAttribute("href", `/hotels/${hotel.id}/rooms/${roomType.id}`);
        expect(screen.queryByRole("heading", { name: "Request a booking" })).not.toBeInTheDocument();
    });
});
