import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import API_BASE_URL from "../../../shared/api/client";
import { createTestHotelImage } from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import HotelImageGallery from "./HotelImageGallery";

describe("HotelImageGallery", () => {
    it("starts on the primary image and allows cycling through gallery images", async () => {
        server.use(
            http.get(`${API_BASE_URL}/hotel-images/hotel/:hotelId`, () =>
                HttpResponse.json([
                    createTestHotelImage({
                        id: "image-1",
                        imageUrl: "/one.jpg",
                    }),
                    createTestHotelImage({
                        id: "image-2",
                        imageUrl: "/two.jpg",
                    }),
                ])
            )
        );
        const user = userEvent.setup();

        renderWithProviders(
            <HotelImageGallery
                hotelId="hotel-1"
                hotelName="Harbor Hotel"
                primaryImageId="image-2"
                primaryImageUrl="/two.jpg"
            />
        );

        expect(await screen.findByRole("img", {
            name: "Harbor Hotel, photo 2 of 2",
        })).toHaveAttribute("src", expect.stringContaining("/two.jpg"));

        await user.click(screen.getByRole("button", {
            name: "Previous photo of Harbor Hotel",
        }));
        expect(screen.getByRole("img", {
            name: "Harbor Hotel, photo 1 of 2",
        })).toHaveAttribute("src", expect.stringContaining("/one.jpg"));
    });

    it("uses the hotel primary image if loading the image list fails", async () => {
        server.use(
            http.get(`${API_BASE_URL}/hotel-images/hotel/:hotelId`, () =>
                HttpResponse.json(
                    { message: "Image service unavailable." },
                    { status: 500 }
                )
            )
        );

        renderWithProviders(
            <HotelImageGallery
                hotelId="hotel-1"
                hotelName="Harbor Hotel"
                primaryImageId={null}
                primaryImageUrl="/fallback.jpg"
            />
        );

        expect(await screen.findByRole("img", {
            name: "Harbor Hotel, photo 1 of 1",
        })).toHaveAttribute("src", expect.stringContaining("/fallback.jpg"));
    });

    it("shows an empty state when neither gallery nor primary images exist", async () => {
        server.use(
            http.get(`${API_BASE_URL}/hotel-images/hotel/:hotelId`, () =>
                HttpResponse.json([])
            )
        );

        renderWithProviders(
            <HotelImageGallery
                hotelId="hotel-1"
                hotelName="Harbor Hotel"
                primaryImageId={null}
                primaryImageUrl={null}
            />
        );

        expect(await screen.findByText("No images available"))
            .toBeInTheDocument();
    });
});
