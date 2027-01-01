import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router";
import { HttpResponse, delay, http } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import API_BASE_URL from "../../../shared/api/client";
import {
    createTestBooking,
    createTestDashboard,
    createTestHotel,
    createTestRoomType,
    createTestUser,
} from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import { ProtectedRoute } from "../../auth";
import type { AuthUser } from "../../auth";
import DashboardPage from "./DashboardPage";

describe("DashboardPage", () => {
    beforeEach(() => {
        server.use(
            http.get(`${API_BASE_URL}/favorites`, () => HttpResponse.json([])),
            http.get(`${API_BASE_URL}/bookings/my-bookings`, () => HttpResponse.json([])),
        );
    });
    it("renders admin booking, hotel, user, and recent-booking statistics", async () => {
        server.use(
            http.get(`${API_BASE_URL}/dashboard/admin`, () =>
                HttpResponse.json(createTestDashboard({
                    totalBookings: 42,
                    pendingBookings: 7,
                    approvedBookings: 31,
                    totalHotels: 6,
                    activeHotels: 5,
                    totalUsers: 57,
                    recentBookings: [
                        createTestBooking({
                            hotelName: "Admin Report Hotel",
                            roomNumber: "A-12",
                            totalPrice: 350,
                            status: "Submitted",
                        }),
                    ],
                }))
            )
        );

        renderDashboard(createTestUser({ roles: ["Admin"] }));

        expect(await screen.findByRole("heading", { name: "Dashboard" }))
            .toBeInTheDocument();
        expect(screen.getByText("Total Bookings")).toBeInTheDocument();
        expect(screen.getByText("Pending Bookings")).toBeInTheDocument();
        expect(screen.getByText("Approved Bookings")).toBeInTheDocument();
        expect(screen.getByText("Total Hotels")).toBeInTheDocument();
        expect(screen.getByText("Active Hotels")).toBeInTheDocument();
        expect(screen.getByText("Total Users")).toBeInTheDocument();
        expect(screen.getByText("42")).toBeInTheDocument();
        expect(screen.getByText("57")).toBeInTheDocument();
        expect(screen.getByText("Admin Report Hotel")).toBeInTheDocument();
        expect(screen.getByText("A-12")).toBeInTheDocument();
        expect(screen.getByText("$350.00")).toBeInTheDocument();
        expect(screen.getByText("Submitted")).toBeInTheDocument();
    });

    it("renders manager hotel statistics and relevant recent bookings", async () => {
        server.use(
            http.get(`${API_BASE_URL}/dashboard/manager`, () =>
                HttpResponse.json(createTestDashboard({
                    totalBookings: 18,
                    pendingBookings: 4,
                    approvedBookings: 12,
                    totalHotels: 3,
                    activeHotels: 2,
                    totalUsers: 100,
                    managerAnalytics: {
                        totalRooms: 142,
                        activeBookings: 18,
                        checkInsToday: 12,
                        monthlyRevenue: 64820,
                        averageBookingValue: 795,
                        activeRooms: 100,
                        occupiedRooms: 82,
                        averageReviewRating: 4.8,
                        totalReviewCount: 14,
                        propertyMetrics: [],
                        monthlyMetrics: [
                            {
                                month: "2030-01-01T00:00:00Z",
                                bookingCount: 42,
                                revenue: 42000,
                            },
                        ],
                        bookingStatuses: [
                            { status: "Approved", count: 12 },
                            { status: "Submitted", count: 4 },
                            { status: "Cancelled", count: 2 },
                        ],
                        mostBookedRoomTypes: [
                            {
                                roomTypeId: "room-type-1",
                                hotelId: "manager-hotel",
                                name: "Executive Suite",
                                hotelName: "Manager's Seaside Hotel",
                                pricePerNight: 255,
                                bookingCount: 18,
                            },
                        ],
                        recentReviews: [
                            {
                                id: "review-1",
                                guestName: "Guest Reviewer",
                                hotelName: "Manager's Seaside Hotel",
                                rating: 5,
                                comment: "A lovely stay.",
                                createdAt: "2030-01-01T00:00:00Z",
                            },
                        ],
                        recentReservations: [
                            {
                                id: "reservation-1",
                                hotelId: "manager-hotel",
                                guestName: "Manager Guest",
                                hotelName: "Manager's Seaside Hotel",
                                roomTypeName: "Executive Suite",
                                checkIn: "2030-01-14T00:00:00Z",
                                checkOut: "2030-01-18T00:00:00Z",
                                createdAt: "2030-01-01T00:00:00Z",
                                status: "Approved",
                                paymentStatus: "Paid",
                                totalPrice: 510,
                            },
                        ],
                    },
                }))
            )
        );

        renderDashboard(createTestUser({ roles: ["HotelManager"] }));

        expect(await screen.findByRole("heading", { name: "Welcome back, Guest User" }))
            .toBeInTheDocument();
        expect(screen.getByText("Active bookings")).toBeInTheDocument();
        expect(screen.getByText("Total hotels")).toBeInTheDocument();
        expect(screen.getByText("Active hotels")).toBeInTheDocument();
        expect(screen.queryByText("Total Users")).not.toBeInTheDocument();
        expect(screen.getAllByText("Manager's Seaside Hotel").length).toBeGreaterThan(0);
        expect(screen.getAllByText("Executive Suite").length).toBeGreaterThan(0);
        expect(screen.getByText("Manager Guest")).toBeInTheDocument();
        expect(screen.getAllByText("Confirmed").length).toBeGreaterThan(0);
        expect(screen.getByText("Monthly revenue")).toBeInTheDocument();
        expect(screen.getByText("$64,820.00")).toBeInTheDocument();
    });

    it("renders customer booking information without admin-only statistics", async () => {
        const upcomingBooking = createTestBooking({
            id: "upcoming-booking",
            hotelId: "customer-hotel",
            hotelName: "Customer's City Stay",
            roomNumber: "C-8",
            checkIn: "2030-05-10T00:00:00.000Z",
            checkOut: "2030-05-12T00:00:00.000Z",
            status: "Approved",
        });
        const customerBookings = [
            upcomingBooking,
            createTestBooking({
                id: "submitted-booking",
                hotelName: "Submitted Stay",
                status: "Submitted",
            }),
            createTestBooking({
                id: "completed-booking",
                hotelName: "Completed Stay",
                status: "Completed",
            }),
            createTestBooking({
                id: "cancelled-booking",
                hotelName: "Cancelled Stay",
                status: "Cancelled",
            }),
            createTestBooking({
                id: "rejected-booking",
                hotelName: "Rejected Stay",
                status: "Rejected",
            }),
        ];
        const favorite = createTestHotel({
            id: "saved-hotel",
            name: "Saved Hotel",
            averageRating: 9.1,
            reviewCount: 84,
        });
        const recommended = createTestHotel({
            id: "recommended-hotel",
            name: "Recommended Hotel",
            averageRating: 9.4,
            reviewCount: 126,
        });

        server.use(
            http.get(`${API_BASE_URL}/dashboard/customer`, () =>
                HttpResponse.json(createTestDashboard({
                    totalBookings: 5,
                    pendingBookings: 1,
                    approvedBookings: 3,
                    totalHotels: 77,
                    activeHotels: 66,
                    totalUsers: 55,
                    recentBookings: [
                        createTestBooking({
                            ...upcomingBooking,
                        }),
                    ],
                }))
            ),
            http.get(`${API_BASE_URL}/bookings/my-bookings`, () =>
                HttpResponse.json(customerBookings)
            ),
            http.get(`${API_BASE_URL}/hotels/customer-hotel`, () =>
                HttpResponse.json(createTestHotel({
                    id: "customer-hotel",
                    name: "Customer's City Stay",
                    address: "11 City Road",
                    primaryImageUrl: "/images/customer-hotel.png",
                }))
            ),
            http.get(`${API_BASE_URL}/favorites`, () =>
                HttpResponse.json([favorite])
            ),
            http.get(`${API_BASE_URL}/hotels/search`, () =>
                HttpResponse.json({
                    items: [favorite, recommended],
                    page: 1,
                    pageSize: 12,
                    totalCount: 2,
                    totalPages: 1,
                })
            ),
            http.get(`${API_BASE_URL}/roomtypes/hotel/:hotelId`, ({ params }) =>
                HttpResponse.json([
                    createTestRoomType({
                        hotelId: String(params.hotelId),
                        pricePerNight: 180,
                    }),
                ])
            ),
        );

        renderDashboard(createTestUser({ roles: ["Customer"] }));

        expect(await screen.findByRole("heading", { name: "Dashboard" }))
            .toBeInTheDocument();
        expect(screen.getByText("5")).toBeInTheDocument();
        expect(screen.getByText("Upcoming Stays").previousElementSibling)
            .toHaveTextContent("2");
        expect(screen.getByText("Completed Stays").previousElementSibling)
            .toHaveTextContent("1");
        expect(screen.getByText("Cancelled Bookings").previousElementSibling)
            .toHaveTextContent("1");
        expect(screen.getByRole("heading", { name: "Next Upcoming Stay" }))
            .toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Customer's City Stay" }))
            .toBeInTheDocument();
        expect(await screen.findByText("11 City Road")).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "Recommended for You" }))
            .toBeInTheDocument();
        expect(screen.getByText("Recommended Hotel")).toBeInTheDocument();
        expect(screen.getByText("Saved Hotel")).toBeInTheDocument();
        expect(screen.queryByText("Rejected Stay")).toBeInTheDocument();
        expect(screen.queryByText("Total Hotels")).not.toBeInTheDocument();
        expect(screen.queryByText("Active Hotels")).not.toBeInTheDocument();
        expect(screen.queryByText("Total Users")).not.toBeInTheDocument();
    });

    it("shows loading state until the role-specific dashboard request resolves", async () => {
        server.use(
            http.get(`${API_BASE_URL}/dashboard/manager`, async () => {
                await delay(80);
                return HttpResponse.json(createTestDashboard({
                    totalHotels: 2,
                }));
            })
        );

        renderDashboard(createTestUser({ roles: ["HotelManager"] }));

        expect(screen.getByRole("status"))
            .toHaveTextContent("Loading dashboard...");
        expect(await screen.findByRole("heading", { name: "Welcome back, Guest User" }))
            .toBeInTheDocument();
    });

    it("shows the API error when the role-specific dashboard request fails", async () => {
        server.use(
            http.get(`${API_BASE_URL}/dashboard/admin`, () =>
                HttpResponse.json(
                    { message: "Dashboard service unavailable." },
                    { status: 500 }
                )
            )
        );

        renderDashboard(createTestUser({ roles: ["Admin"] }));

        expect(await screen.findByRole("alert"))
            .toHaveTextContent("Dashboard service unavailable.");
    });

    it("shows the empty recent-bookings state when no activity is returned", async () => {
        server.use(
            http.get(`${API_BASE_URL}/dashboard/customer`, () =>
                HttpResponse.json(createTestDashboard({
                    recentBookings: [],
                }))
            )
        );

        renderDashboard(createTestUser({ roles: ["Customer"] }));

        expect(await screen.findByText("No bookings yet"))
            .toBeInTheDocument();
    });

    it("redirects unauthenticated visitors before requesting dashboard data", async () => {
        let dashboardRequestCount = 0;
        server.use(
            http.get(`${API_BASE_URL}/dashboard/admin`, () => {
                dashboardRequestCount += 1;
                return HttpResponse.json(createTestDashboard());
            }),
            http.get(`${API_BASE_URL}/dashboard/manager`, () => {
                dashboardRequestCount += 1;
                return HttpResponse.json(createTestDashboard());
            }),
            http.get(`${API_BASE_URL}/dashboard/customer`, () => {
                dashboardRequestCount += 1;
                return HttpResponse.json(createTestDashboard());
            })
        );

        renderDashboard();

        expect(await screen.findByRole("heading", { name: "Login page" }))
            .toBeInTheDocument();
        expect(screen.queryByRole("heading", { name: "Dashboard" }))
            .not.toBeInTheDocument();
        expect(dashboardRequestCount).toBe(0);
    });
});

function renderDashboard(user?: AuthUser) {
    return renderWithProviders(<DashboardRoutes />, {
        route: "/dashboard",
        ...(user ? { user } : {}),
    });
}

function DashboardRoutes() {
    return (
        <Routes>
            <Route element={<ProtectedRoute />}>
                <Route path="/dashboard" element={<DashboardPage />} />
            </Route>
            <Route path="/login" element={<h1>Login page</h1>} />
        </Routes>
    );
}
