import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router";
import { HttpResponse, delay, http } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import API_BASE_URL from "../../../shared/api/client";
import {
    createTestBooking,
    createTestDashboard,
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
                    recentBookings: [
                        createTestBooking({
                            hotelName: "Manager's Seaside Hotel",
                            roomNumber: "207",
                            totalPrice: 510,
                            status: "Approved",
                        }),
                    ],
                }))
            )
        );

        renderDashboard(createTestUser({ roles: ["HotelManager"] }));

        expect(await screen.findByRole("heading", { name: "Dashboard" }))
            .toBeInTheDocument();
        expect(screen.getByText("18")).toBeInTheDocument();
        expect(screen.getByText("Total Hotels")).toBeInTheDocument();
        expect(screen.getByText("Active Hotels")).toBeInTheDocument();
        expect(screen.queryByText("Total Users")).not.toBeInTheDocument();
        expect(screen.getByText("Manager's Seaside Hotel")).toBeInTheDocument();
        expect(screen.getByText("207")).toBeInTheDocument();
        expect(screen.getByText("$510.00")).toBeInTheDocument();
        expect(screen.getByText("Approved")).toBeInTheDocument();
    });

    it("renders customer booking information without admin-only statistics", async () => {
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
                            hotelName: "Customer's City Stay",
                            roomNumber: "C-8",
                            status: "Rejected",
                        }),
                    ],
                }))
            )
        );

        renderDashboard(createTestUser({ roles: ["Customer"] }));

        expect(await screen.findByRole("heading", { name: "Dashboard" }))
            .toBeInTheDocument();
        expect(screen.getByText("5")).toBeInTheDocument();
        expect(screen.getAllByText("Customer's City Stay").length).toBeGreaterThan(0);
        expect(screen.getAllByText("Rejected").length).toBeGreaterThan(0);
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
        expect(await screen.findByRole("heading", { name: "Dashboard" }))
            .toBeInTheDocument();
    });

    it("shows an error when the role-specific dashboard request fails", async () => {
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
            .toHaveTextContent("Failed to load dashboard.");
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
        expect(screen.getByText("0 bookings")).toBeInTheDocument();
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
