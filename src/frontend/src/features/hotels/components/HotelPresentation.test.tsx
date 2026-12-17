import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it, vi } from "vitest";
import API_BASE_URL from "../../../services/api";
import {
    createTestHotel,
    createTestRoom,
    createTestRoomType,
} from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import HotelCard from "./HotelCard";
import HotelHeader from "./HotelHeader";
import HotelRoomList from "./HotelRoomList";

describe("HotelCard", () => {
    it("shows hotel details and links to the hotel's detail page", () => {
        const hotel = createTestHotel({
            id: "lake-house",
            name: "Lake House",
            city: "Queenstown",
            country: "New Zealand",
            starRating: 5,
            averageRating: 4.7,
            reviewCount: 9,
            primaryImageUrl: "/lake.jpg",
        });

        renderWithProviders(<HotelCard hotel={hotel} />);

        expect(screen.getByRole("heading", { name: "Lake House" }))
            .toBeInTheDocument();
        expect(screen.getByText("Queenstown, New Zealand"))
            .toBeInTheDocument();
        expect(screen.getByText("4.7")).toBeInTheDocument();
        expect(screen.getByText("9 guest reviews")).toBeInTheDocument();
        expect(screen.getByRole("img", { name: "Lake House" }))
            .toHaveAttribute("src", expect.stringContaining("/lake.jpg"));
        expect(screen.getByRole("link", { name: /Lake House/ }))
            .toHaveAttribute("href", "/hotels/lake-house");
    });

    it("provides an accessible favorite action when one is supplied", async () => {
        const onToggleFavorite = vi.fn();
        const user = userEvent.setup();

        renderWithProviders(
            <HotelCard
                hotel={createTestHotel()}
                isFavorite={false}
                onToggleFavorite={onToggleFavorite}
            />
        );

        await user.click(screen.getByRole("button", { name: "Add to favorites" }));

        expect(onToggleFavorite).toHaveBeenCalledOnce();
    });
});

describe("HotelHeader", () => {
    it("shows hotel summary and the current favorite action", async () => {
        const onToggleFavorite = vi.fn();
        const user = userEvent.setup();

        renderWithProviders(
            <HotelHeader
                hotel={createTestHotel({
                    name: "Forest Inn",
                    address: "9 Pine Road",
                    city: "Bend",
                    country: "USA",
                    averageRating: 4.2,
                    reviewCount: 6,
                })}
                isFavorite
                onToggleFavorite={onToggleFavorite}
            />
        );

        expect(screen.getByRole("heading", { name: "Forest Inn" }))
            .toBeInTheDocument();
        expect(screen.getByText("9 Pine Road, Bend, USA")).toBeInTheDocument();
        expect(screen.getByText("4.2")).toBeInTheDocument();
        expect(screen.getByText("(6 reviews)")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Remove from favorites" }))
            .toBeInTheDocument();

        await user.click(screen.getByRole("button", {
            name: "Remove from favorites",
        }));
        expect(onToggleFavorite).toHaveBeenCalledOnce();
    });
});

describe("HotelRoomList", () => {
    it("lists active rooms from the API and reports the selected room", async () => {
        server.use(
            http.get(`${API_BASE_URL}/rooms/roomtype/:roomTypeId`, () =>
                HttpResponse.json([
                    createTestRoom({
                        id: "room-201",
                        roomNumber: "201",
                        floor: 2,
                    }),
                    createTestRoom({
                        id: "room-202",
                        roomNumber: "202",
                        floor: 2,
                        isActive: false,
                    }),
                ])
            )
        );
        const onRoomSelect = vi.fn();
        const user = userEvent.setup();

        renderWithProviders(
            <HotelRoomList
                roomTypes={[createTestRoomType({ name: "Garden Suite" })]}
                selectedRoomId={null}
                onRoomSelect={onRoomSelect}
            />
        );

        const room = await screen.findByRole("radio", { name: /Room 201/ });
        expect(room).toBeInTheDocument();
        expect(screen.queryByText("Room 202")).not.toBeInTheDocument();
        expect(screen.getByText("Garden Suite")).toBeInTheDocument();

        await user.click(room);
        expect(onRoomSelect).toHaveBeenCalledWith("room-201");
    });

    it("shows the empty message when there are no room types", () => {
        renderWithProviders(
            <HotelRoomList
                roomTypes={[]}
                selectedRoomId={null}
                onRoomSelect={vi.fn()}
            />
        );

        expect(screen.getByText("No room types found for this hotel."))
            .toBeInTheDocument();
    });
});
