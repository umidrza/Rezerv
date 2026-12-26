import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it, vi } from "vitest";
import API_BASE_URL from "../../../shared/api/client";
import {
    createTestHotel,
    createTestRoomType,
} from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import HotelCard from "./HotelCard";

describe("HotelCard", () => {
    it("renders the horizontal variant with the lowest room price", async () => {
        server.use(
            http.get(`${API_BASE_URL}/roomtypes/hotel/:hotelId`, () =>
                HttpResponse.json([
                    createTestRoomType({ pricePerNight: 180 }),
                    createTestRoomType({ pricePerNight: 240 }),
                ])
            )
        );

        renderWithProviders(
            <HotelCard
                variant="horizontal"
                hotel={createTestHotel({
                    id: "lake-house",
                    name: "Lake House",
                    city: "Queenstown",
                    country: "New Zealand",
                })}
                nights={3}
            />
        );

        expect(await screen.findByText("$180.00")).toBeInTheDocument();
        expect(screen.getByText("$540.00 total for 3 nights")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "View Details" }))
            .toHaveAttribute("href", "/hotels/lake-house");
    });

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

