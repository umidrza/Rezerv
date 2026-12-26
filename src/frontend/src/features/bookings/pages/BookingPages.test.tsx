import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { HttpResponse, delay, http } from "msw";
import { describe, expect, it } from "vitest";
import API_BASE_URL from "../../../shared/api/client";
import { createTestBooking, createTestUser } from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import { ProtectedRoute } from "../../auth";
import BookingDetailsPage from "./BookingDetailsPage";
import HotelBookingsPage from "./HotelBookingsPage";
import MyBookingsPage from "./MyBookingsPage";
import { formatBookingDate } from "../utils/bookingUtils";

describe("MyBookingsPage", () => {
    it("says payment does not automatically approve the booking", async () => {
        server.use(
            http.get(`${API_BASE_URL}/bookings/my-bookings`, () =>
                HttpResponse.json([createTestBooking({ status: "Submitted" })])
            )
        );

        renderMyBookings("/my-bookings?payment=success&bookingId=booking-1");

        expect(await screen.findByText(
            "Checkout completed. Your booking request remains submitted and awaits hotel manager approval."
        )).toBeInTheDocument();
    });

    it("lists bookings, statuses, and details links, with cancellation only when supported", async () => {
        server.use(
            http.get(`${API_BASE_URL}/bookings/my-bookings`, () =>
                HttpResponse.json([
                    createTestBooking({ id: "submitted", status: "Submitted" }),
                    createTestBooking({ id: "approved", status: "Approved" }),
                    createTestBooking({ id: "rejected", status: "Rejected" }),
                ])
            )
        );

        renderMyBookings();

        expect(await screen.findByRole("heading", { name: "My Bookings" }))
            .toBeInTheDocument();
        expect(screen.getAllByRole("heading", { name: "Test Hotel" })).toHaveLength(3);
        expect(screen.getByText("Submitted")).toBeInTheDocument();
        expect(screen.getByText("Approved")).toBeInTheDocument();
        expect(screen.getByText("Rejected")).toBeInTheDocument();
        expect(screen.getAllByRole("button", { name: "Cancel Booking" }))
            .toHaveLength(2);
        expect(screen.getAllByRole("link", { name: "View details →" })[0])
            .toHaveAttribute("href", "/bookings/submitted");
    });

    it("shows an empty state when the customer has no bookings", async () => {
        server.use(
            http.get(`${API_BASE_URL}/bookings/my-bookings`, () =>
                HttpResponse.json([])
            )
        );

        renderMyBookings();

        expect(await screen.findByRole("heading", { name: "No bookings yet" }))
            .toBeInTheDocument();
    });

    it("shows a loading state while bookings load", async () => {
        server.use(
            http.get(`${API_BASE_URL}/bookings/my-bookings`, async () => {
                await delay(80);
                return HttpResponse.json([]);
            })
        );

        renderMyBookings();

        expect(screen.getByRole("status"))
            .toHaveTextContent("Loading your bookings...");
        expect(await screen.findByRole("heading", { name: "No bookings yet" }))
            .toBeInTheDocument();
    });

    it("displays errors returned while loading bookings", async () => {
        server.use(
            http.get(`${API_BASE_URL}/bookings/my-bookings`, () =>
                HttpResponse.json(
                    { message: "Bookings could not be loaded." },
                    { status: 500 }
                )
            )
        );

        renderMyBookings();

        expect(await screen.findByRole("alert"))
            .toHaveTextContent("Bookings could not be loaded.");
    });

    it("cancels an eligible booking after confirmation and updates its status", async () => {
        let cancellationUrl = "";
        server.use(
            http.get(`${API_BASE_URL}/bookings/my-bookings`, () =>
                HttpResponse.json([
                    createTestBooking({ id: "submitted", status: "Submitted" }),
                ])
            ),
            http.put(`${API_BASE_URL}/bookings/:bookingId/cancel`, ({ request }) => {
                cancellationUrl = request.url;
                return new HttpResponse(null, { status: 204 });
            })
        );
        const user = userEvent.setup();

        renderMyBookings();
        await user.click(await screen.findByRole("button", {
            name: "Cancel Booking",
        }));
        await user.click(await screen.findByRole("button", {
            name: "Cancel booking",
        }));
        expect(cancellationUrl).toContain("/bookings/submitted/cancel");
        expect((await screen.findAllByText("Cancelled")).length).toBeGreaterThan(0);
        expect(screen.queryByRole("button", { name: "Cancel Booking" }))
            .not.toBeInTheDocument();
    });

    it("preserves booking status and reports cancellation failures", async () => {
        server.use(
            http.get(`${API_BASE_URL}/bookings/my-bookings`, () =>
                HttpResponse.json([
                    createTestBooking({ id: "submitted", status: "Submitted" }),
                ])
            ),
            http.put(`${API_BASE_URL}/bookings/:bookingId/cancel`, () =>
                HttpResponse.json(
                    { message: "This booking can no longer be cancelled." },
                    { status: 409 }
                )
            )
        );
        const user = userEvent.setup();

        renderMyBookings();
        await user.click(await screen.findByRole("button", {
            name: "Cancel Booking",
        }));
        await user.click(await screen.findByRole("button", {
            name: "Cancel booking",
        }));

        expect(await screen.findByRole("alert"))
            .toHaveTextContent("This booking can no longer be cancelled.");
        expect(screen.getByText("Submitted")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Cancel Booking" }))
            .toBeEnabled();
    });
});

describe("BookingDetailsPage", () => {
    it("shows room, guest, dates, status, and price details", async () => {
        const booking = createTestBooking({
            id: "booking-details",
            hotelName: "Riverside Hotel",
            roomTypeName: "River Suite",
            roomNumber: "508",
            numberOfGuests: 3,
            checkIn: "2030-05-10T00:00:00.000Z",
            checkOut: "2030-05-12T00:00:00.000Z",
            pricePerNight: 150,
            totalPrice: 300,
            status: "Approved",
        });
        server.use(
            http.get(`${API_BASE_URL}/bookings/:bookingId`, () =>
                HttpResponse.json(booking)
            )
        );

        renderBookingDetails();

        expect(await screen.findByRole("heading", { name: "Booking Details" }))
            .toBeInTheDocument();
        expect(screen.getByText("Approved")).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Riverside Hotel" }))
            .toBeInTheDocument();
        expect(screen.getByText("River Suite")).toBeInTheDocument();
        expect(screen.getByText("508")).toBeInTheDocument();
        expect(screen.getByText("3")).toBeInTheDocument();
        expect(screen.getByText(formatBookingDate(booking.checkIn)))
            .toBeInTheDocument();
        expect(screen.getByText(formatBookingDate(booking.checkOut)))
            .toBeInTheDocument();
        expect(screen.getByText("$150.00")).toBeInTheDocument();
        expect(screen.getByText("$300.00")).toBeInTheDocument();
        expect(screen.getByRole("group", { name: "2 nights stay" }))
            .toBeInTheDocument();
        expect(screen.getByRole("link", { name: "← Back to my bookings" }))
            .toHaveAttribute("href", "/my-bookings");
    });

    it("shows loading and API error states", async () => {
        server.use(
            http.get(`${API_BASE_URL}/bookings/:bookingId`, async () => {
                await delay(60);
                return HttpResponse.json(
                    { message: "Booking no longer exists." },
                    { status: 404 }
                );
            })
        );

        renderBookingDetails();

        expect(screen.getByRole("status"))
            .toHaveTextContent("Loading booking details...");
        expect(await screen.findByRole("alert"))
            .toHaveTextContent("Booking no longer exists.");
    });
});

describe("HotelBookingsPage", () => {
    it("lists hotel bookings and only offers actions for submitted requests", async () => {
        server.use(
            http.get(`${API_BASE_URL}/bookings/hotel/:hotelId`, () =>
                HttpResponse.json([
                    createTestBooking({
                        id: "pending",
                        hotelName: "City Hotel",
                        status: "Submitted",
                    }),
                    createTestBooking({
                        id: "approved",
                        hotelName: "City Hotel",
                        status: "Approved",
                    }),
                ])
            )
        );

        renderHotelBookings();

        expect(await screen.findByRole("heading", { name: "Hotel Bookings" }))
            .toBeInTheDocument();
        expect(screen.getAllByText("City Hotel")).toHaveLength(2);
        expect(screen.getByText("Submitted")).toBeInTheDocument();
        expect(screen.getByText("Approved")).toBeInTheDocument();
        expect(screen.getAllByRole("button", { name: "Accept" }))
            .toHaveLength(1);
        expect(screen.getAllByRole("button", { name: "Reject" }))
            .toHaveLength(1);
    });

    it("approves a booking and updates its displayed status", async () => {
        let approvalUrl = "";
        server.use(
            http.get(`${API_BASE_URL}/bookings/hotel/:hotelId`, () =>
                HttpResponse.json([
                    createTestBooking({ id: "pending", status: "Submitted" }),
                ])
            ),
            http.put(`${API_BASE_URL}/bookings/:bookingId/approve`, ({ request }) => {
                approvalUrl = request.url;
                return new HttpResponse(null, { status: 204 });
            })
        );
        const user = userEvent.setup();

        renderHotelBookings();
        await user.click(await screen.findByRole("button", { name: "Accept" }));

        expect(approvalUrl).toContain("/bookings/pending/approve");
        expect(await screen.findByText("Approved")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Accept" }))
            .not.toBeInTheDocument();
    });

    it("rejects a booking and updates its displayed status", async () => {
        let rejectionUrl = "";
        server.use(
            http.get(`${API_BASE_URL}/bookings/hotel/:hotelId`, () =>
                HttpResponse.json([
                    createTestBooking({ id: "pending", status: "Submitted" }),
                ])
            ),
            http.put(`${API_BASE_URL}/bookings/:bookingId/reject`, ({ request }) => {
                rejectionUrl = request.url;
                return new HttpResponse(null, { status: 204 });
            })
        );
        const user = userEvent.setup();

        renderHotelBookings();
        await user.click(await screen.findByRole("button", { name: "Reject" }));
        await user.click(await screen.findByRole("button", {
            name: "Reject booking",
        }));

        expect(rejectionUrl).toContain("/bookings/pending/reject");
        expect(await screen.findByText("Rejected")).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Reject" }))
            .not.toBeInTheDocument();
    });

    it("reports unauthorized manager booking requests", async () => {
        server.use(
            http.get(`${API_BASE_URL}/bookings/hotel/:hotelId`, () =>
                HttpResponse.json(
                    { message: "You cannot access bookings for this hotel." },
                    { status: 403 }
                )
            )
        );

        renderHotelBookings();

        expect(await screen.findByRole("alert"))
            .toHaveTextContent("You cannot access bookings for this hotel.");
    });

    it("blocks customers from the manager route before requesting hotel bookings", async () => {
        let bookingRequestCount = 0;
        server.use(
            http.get(`${API_BASE_URL}/bookings/hotel/:hotelId`, () => {
                bookingRequestCount += 1;
                return HttpResponse.json([]);
            })
        );

        renderWithProviders(<HotelBookingsRoute />, {
            route: "/hotels/hotel-1/bookings",
            user: createTestUser({ roles: ["Customer"] }),
        });

        expect(await screen.findByText("Home page")).toBeInTheDocument();
        expect(bookingRequestCount).toBe(0);
    });
});

function renderMyBookings(route = "/my-bookings") {
    return renderWithProviders(<MyBookingsPage />, {
        route,
        user: createTestUser({ roles: ["Customer"] }),
    });
}

function renderBookingDetails() {
    return renderWithProviders(
        <Routes>
            <Route path="/bookings/:id" element={<BookingDetailsPage />} />
        </Routes>,
        {
            route: "/bookings/booking-details",
            user: createTestUser({ roles: ["Customer"] }),
        }
    );
}

function renderHotelBookings() {
    return renderWithProviders(<HotelBookingsRoute />, {
        route: "/hotels/hotel-1/bookings",
        user: createTestUser({ roles: ["HotelManager"] }),
    });
}

function HotelBookingsRoute() {
    return (
        <Routes>
            <Route
                element={
                    <ProtectedRoute allowedRoles={["Admin", "HotelManager"]} />
                }
            >
                <Route
                    path="/hotels/:hotelId/bookings"
                    element={<HotelBookingsPage />}
                />
            </Route>
            <Route path="/" element={<p>Home page</p>} />
        </Routes>
    );
}
