import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { HttpResponse, delay, http } from "msw";
import { describe, expect, it } from "vitest";
import API_BASE_URL from "../../../shared/api/client";
import {
    createTestHotel,
    createTestHotelImage,
    createTestHotelReview,
    createTestRoom,
    createTestRoomType,
    createTestUser,
} from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import HotelDetailsPage from "./HotelDetailsPage";

describe("HotelDetailsPage", () => {
    it("renders hotel details, images, room types, rooms, and reviews", async () => {
        configureDetailsApi();

        renderHotelDetails();

        expect(await screen.findByRole("heading", { name: "Harbor Hotel" }))
            .toBeInTheDocument();
        expect(screen.getByText("12 Ocean Road, Bay City, Canada"))
            .toBeInTheDocument();
        expect(screen.getByText("4.8")).toBeInTheDocument();
        expect(screen.getByText("(1 review)")).toBeInTheDocument();
        expect(await screen.findByRole("img", {
            name: "Harbor Hotel, photo 1 of 2",
        })).toHaveAttribute("src", expect.stringContaining("/harbor.jpg"));
        expect(await screen.findByRole("heading", { name: "Ocean View" }))
            .toBeInTheDocument();
        expect(await screen.findByText("Room 204")).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Guest Reviews (1)" }))
            .toBeInTheDocument();
        expect(screen.getByText("The view was wonderful."))
            .toBeInTheDocument();
    });

    it("shows a loading state while the hotel details request is pending", async () => {
        configureDetailsApi();
        server.use(
            http.get(`${API_BASE_URL}/hotels/:hotelId`, async () => {
                await delay(80);
                return HttpResponse.json(createTestHotel({ name: "Harbor Hotel" }));
            })
        );

        renderHotelDetails();

        expect(screen.getByText("Loading hotel details..."))
            .toBeInTheDocument();
        expect(await screen.findByRole("heading", { name: "Harbor Hotel" }))
            .toBeInTheDocument();
    });

    it("displays the API error when hotel details cannot be loaded", async () => {
        configureDetailsApi();
        server.use(
            http.get(`${API_BASE_URL}/hotels/:hotelId`, () =>
                HttpResponse.json(
                    { message: "Hotel details are unavailable." },
                    { status: 500 }
                )
            )
        );

        renderHotelDetails();

        expect(await screen.findByRole("alert"))
            .toHaveTextContent("Hotel details are unavailable.");
    });

    it("handles a nonexistent hotel", async () => {
        configureDetailsApi();
        server.use(
            http.get(`${API_BASE_URL}/hotels/:hotelId`, () =>
                HttpResponse.json(
                    { message: "Hotel not found." },
                    { status: 404 }
                )
            )
        );

        renderHotelDetails();

        expect(await screen.findByRole("alert"))
            .toHaveTextContent("Hotel not found.");
        expect(screen.getByRole("link", { name: "Back to hotels" }))
            .toHaveAttribute("href", "/hotels");
    });

    it("shows the review form only when the customer is eligible", async () => {
        configureDetailsApi();
        server.use(
            http.get(`${API_BASE_URL}/hotels/:hotelId/reviews`, () =>
                HttpResponse.json([])
            ),
            http.get(`${API_BASE_URL}/hotels/:hotelId/reviews/eligibility`, () =>
                HttpResponse.json(true)
            )
        );

        renderHotelDetails(createTestUser());

        expect(await screen.findByRole("heading", { name: "Write a Review" }))
            .toBeInTheDocument();
        expect(screen.getByText(
            "No reviews yet. Be the first to review this hotel!"
        )).toBeInTheDocument();
    });

    it("submits a review and displays it in the hotel's review list", async () => {
        let submittedReview: { rating: number; comment: string } | undefined;
        configureDetailsApi();
        server.use(
            http.get(`${API_BASE_URL}/hotels/:hotelId/reviews`, () =>
                HttpResponse.json([])
            ),
            http.get(`${API_BASE_URL}/hotels/:hotelId/reviews/eligibility`, () =>
                HttpResponse.json(true)
            ),
            http.post(`${API_BASE_URL}/hotels/:hotelId/reviews`, async ({ request }) => {
                const reviewRequest = await request.json() as {
                    rating: number;
                    comment: string;
                };
                submittedReview = reviewRequest;
                return HttpResponse.json(createTestHotelReview({
                    id: "created-review",
                    hotelId: "harbor-hotel",
                    userName: "Current Guest",
                    ...reviewRequest,
                }));
            })
        );
        const user = userEvent.setup();

        renderHotelDetails(createTestUser());

        await user.click(await screen.findByRole("button", {
            name: "Rate 4 out of 5",
        }));
        await user.type(
            screen.getByLabelText("Your Review"),
            "  I would stay here again.  "
        );
        await user.click(screen.getByRole("button", { name: "Submit Review" }));

        expect(await screen.findByRole("heading", {
            name: "Guest Reviews (1)",
        })).toBeInTheDocument();
        expect(screen.getByText("I would stay here again.")).toBeInTheDocument();
        expect(submittedReview).toEqual({
            rating: 4,
            comment: "I would stay here again.",
        });
        expect(screen.queryByRole("heading", { name: "Write a Review" }))
            .not.toBeInTheDocument();
    });

    it("shows review submission API errors without clearing the form", async () => {
        configureDetailsApi();
        server.use(
            http.get(`${API_BASE_URL}/hotels/:hotelId/reviews/eligibility`, () =>
                HttpResponse.json(true)
            ),
            http.post(`${API_BASE_URL}/hotels/:hotelId/reviews`, () =>
                HttpResponse.json(
                    { message: "Only completed stays can be reviewed." },
                    { status: 403 }
                )
            )
        );
        const user = userEvent.setup();

        renderHotelDetails(createTestUser());

        const comment = await screen.findByLabelText("Your Review");
        await user.type(comment, "Review awaiting approval.");
        await user.click(screen.getByRole("button", { name: "Submit Review" }));

        const alerts = await screen.findAllByRole("alert");
        expect(alerts.some((alert) =>
            alert.textContent?.includes("Only completed stays can be reviewed.")
        )).toBe(true);
        expect(screen.getByLabelText("Your Review"))
            .toHaveValue("Review awaiting approval.");
    });
});

function renderHotelDetails(user?: ReturnType<typeof createTestUser>) {
    return renderWithProviders(
        <Routes>
            <Route path="/hotels/:id" element={<HotelDetailsPage />} />
        </Routes>,
        {
            route: "/hotels/harbor-hotel",
            ...(user ? { user } : {}),
        }
    );
}

function configureDetailsApi() {
    const hotel = createTestHotel({
        id: "harbor-hotel",
        name: "Harbor Hotel",
        address: "12 Ocean Road",
        city: "Bay City",
        country: "Canada",
        primaryImageId: "image-1",
        primaryImageUrl: "/harbor.jpg",
        averageRating: 4.8,
        reviewCount: 1,
    });
    const roomType = createTestRoomType({
        id: "room-type-1",
        hotelId: hotel.id,
        name: "Ocean View",
        capacity: 3,
        pricePerNight: 180,
    });

    server.use(
        http.get(`${API_BASE_URL}/hotels/:hotelId`, () =>
            HttpResponse.json(hotel)
        ),
        http.get(`${API_BASE_URL}/roomtypes/hotel/:hotelId`, () =>
            HttpResponse.json([roomType])
        ),
        http.get(`${API_BASE_URL}/rooms/roomtype/:roomTypeId`, () =>
            HttpResponse.json([
                createTestRoom({
                    id: "room-204",
                    roomTypeId: roomType.id,
                    roomNumber: "204",
                    floor: 2,
                }),
            ])
        ),
        http.get(`${API_BASE_URL}/hotel-images/hotel/:hotelId`, () =>
            HttpResponse.json([
                createTestHotelImage({
                    id: "image-1",
                    hotelId: hotel.id,
                    imageUrl: "/harbor.jpg",
                }),
                createTestHotelImage({
                    id: "image-2",
                    hotelId: hotel.id,
                    imageUrl: "/pool.jpg",
                }),
            ])
        ),
        http.get(`${API_BASE_URL}/hotels/:hotelId/reviews`, () =>
            HttpResponse.json([
                createTestHotelReview({
                    hotelId: hotel.id,
                    userName: "Alex",
                    comment: "The view was wonderful.",
                }),
            ])
        ),
        http.get(`${API_BASE_URL}/hotels/:hotelId/reviews/eligibility`, () =>
            HttpResponse.json(false)
        ),
        http.get(`${API_BASE_URL}/favorites/:hotelId/status`, () =>
            HttpResponse.json(false)
        )
    );
}
