import { screen } from "@testing-library/react";
import { HttpResponse, delay, http } from "msw";
import { describe, expect, it } from "vitest";
import { Route, Routes, useLocation } from "react-router";
import API_BASE_URL from "../../shared/api/client";
import { createTestUser } from "../../test/factories";
import { server } from "../../test/mocks/server";
import { renderWithProviders } from "../../test/test-utils";
import ProtectedRoute from "./ProtectedRoute";

describe("ProtectedRoute", () => {
    it("redirects an anonymous visitor to login and preserves their requested route", async () => {
        renderWithProviders(<ProtectedRoutes />, { route: "/my-bookings" });

        expect(await screen.findByText("Login page")).toBeInTheDocument();
        expect(screen.getByText("Requested route: /my-bookings"))
            .toBeInTheDocument();
        expect(screen.queryByText("My bookings")).not.toBeInTheDocument();
    });

    it("allows any authenticated role on routes without a role restriction", async () => {
        renderWithProviders(<ProtectedRoutes />, {
            route: "/dashboard",
            user: createTestUser({ roles: ["Customer"] }),
        });

        expect(await screen.findByText("Dashboard")).toBeInTheDocument();
    });

    it.each([
        ["Admin", "/admin", "Admin tools"],
        ["HotelManager", "/manage", "Hotel management"],
        ["Customer", "/my-bookings", "My bookings"],
    ] as const)(
        "allows %s users to access their permitted route",
        async (role, route, content) => {
            renderWithProviders(<ProtectedRoutes />, {
                route,
                user: createTestUser({ roles: [role] }),
            });

            expect(await screen.findByText(content)).toBeInTheDocument();
        }
    );

    it.each([
        ["Customer", "/manage"],
        ["HotelManager", "/my-bookings"],
        ["Customer", "/admin"],
    ] as const)(
        "redirects %s users away from the restricted route",
        async (role, route) => {
            renderWithProviders(<ProtectedRoutes />, {
                route,
                user: createTestUser({ roles: [role] }),
            });

            expect(await screen.findByText("Home page")).toBeInTheDocument();
            expect(screen.queryByText("Admin tools")).not.toBeInTheDocument();
            expect(screen.queryByText("Hotel management")).not.toBeInTheDocument();
            expect(screen.queryByText("My bookings")).not.toBeInTheDocument();
        }
    );

    it.each([
        ["Admin", "Hotel management"],
        ["HotelManager", "Hotel management"],
    ] as const)(
        "allows %s users through a route shared by multiple roles",
        async (role, expectedContent) => {
            renderWithProviders(<ProtectedRoutes />, {
                route: "/shared-management",
                user: createTestUser({ roles: [role] }),
            });

            expect(await screen.findByText(expectedContent))
                .toBeInTheDocument();
        }
    );

    it("shows a loading status while the server restores the session", async () => {
        server.use(
            http.get(`${API_BASE_URL}/auth/me`, async () => {
                await delay(80);
                return HttpResponse.json(
                    { message: "Unauthenticated." },
                    { status: 401 }
                );
            })
        );

        renderWithProviders(<ProtectedRoutes />, { route: "/dashboard" });

        expect(screen.getByRole("status"))
            .toHaveTextContent("Checking your session...");
        expect(await screen.findByText("Login page")).toBeInTheDocument();
    });
});

function ProtectedRoutes() {
    return (
        <Routes>
            <Route path="/login" element={<LoginRedirect />} />
            <Route path="/" element={<p>Home page</p>} />
            <Route element={<ProtectedRoute />}>
                <Route path="/dashboard" element={<p>Dashboard</p>} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={["Admin"]} />}>
                <Route path="/admin" element={<p>Admin tools</p>} />
            </Route>
            <Route element={
                <ProtectedRoute allowedRoles={["Admin", "HotelManager"]} />
            }>
                <Route path="/manage" element={<p>Hotel management</p>} />
                <Route path="/shared-management" element={<p>Hotel management</p>} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={["Customer"]} />}>
                <Route path="/my-bookings" element={<p>My bookings</p>} />
            </Route>
        </Routes>
    );
}

function LoginRedirect() {
    const location = useLocation();
    const from = (location.state as { from?: { pathname?: string } } | null)?.from;

    return (
        <div>
            <p>Login page</p>
            {from?.pathname && <p>Requested route: {from.pathname}</p>}
        </div>
    );
}
