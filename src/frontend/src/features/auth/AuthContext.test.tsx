import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import API_BASE_URL, { getJson } from "../../shared/api/client";
import { createTestUser } from "../../test/factories";
import { server } from "../../test/mocks/server";
import { renderWithProviders } from "../../test/test-utils";
import { useAuth } from "./hooks/useAuth";

describe("AuthProvider", () => {
    it("restores the authenticated user and role from the current-user endpoint", async () => {
        server.use(
            http.get(`${API_BASE_URL}/auth/me`, () =>
                HttpResponse.json(createTestUser({
                    name: "Restored Manager",
                    roles: ["HotelManager"],
                }))
            )
        );

        renderWithProviders(<AuthHarness />);

        expect(await screen.findByText("Restored Manager"))
            .toBeInTheDocument();
        expect(screen.getByText("Roles: HotelManager")).toBeInTheDocument();
        expect(screen.getByText("Status: Authenticated")).toBeInTheDocument();
    });

    it("starts anonymous when the current-user endpoint rejects the session", async () => {
        renderWithProviders(<AuthHarness />);

        expect(await screen.findByText("Anonymous")).toBeInTheDocument();
        expect(screen.getByText("Status: Unauthenticated")).toBeInTheDocument();
    });

    it("clears the authenticated user after a successful logout request", async () => {
        let logoutRequestCount = 0;
        server.use(
            http.get(`${API_BASE_URL}/auth/me`, () =>
                HttpResponse.json(createTestUser({
                    name: "Hotel Manager",
                    roles: ["HotelManager"],
                }))
            ),
            http.post(`${API_BASE_URL}/auth/logout`, () => {
                logoutRequestCount += 1;
                return new HttpResponse(null, { status: 204 });
            })
        );
        const user = userEvent.setup();

        renderWithProviders(<AuthHarness />);

        expect(await screen.findByText("Hotel Manager")).toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Sign out" }));

        expect(await screen.findByText("Anonymous")).toBeInTheDocument();
        expect(logoutRequestCount).toBe(1);
    });

    it("clears the user when a protected API request returns unauthorized", async () => {
        server.use(
            http.get(`${API_BASE_URL}/auth/me`, () =>
                HttpResponse.json(createTestUser({
                    name: "Expired Session User",
                }))
            ),
            http.get(`${API_BASE_URL}/protected-resource`, () =>
                HttpResponse.json(
                    { message: "Your session has expired." },
                    { status: 401 }
                )
            )
        );
        const user = userEvent.setup();

        renderWithProviders(<AuthHarness />);

        expect(await screen.findByText("Expired Session User"))
            .toBeInTheDocument();
        await user.click(screen.getByRole("button", {
            name: "Request protected resource",
        }));

        expect(await screen.findByText("Anonymous")).toBeInTheDocument();
        expect(screen.getByText("Status: Unauthenticated")).toBeInTheDocument();
    });
});

function AuthHarness() {
    const auth = useAuth();

    return (
        <div>
            <p>{auth.user?.name ?? "Anonymous"}</p>
            <p>Roles: {auth.user?.roles.join(",") ?? "none"}</p>
            <p>Status: {auth.isAuthenticated ? "Authenticated" : "Unauthenticated"}</p>
            <button type="button" onClick={() => void auth.logout()}>
                Sign out
            </button>
            <button
                type="button"
                onClick={() => void getJson("/protected-resource").catch(() => undefined)}
            >
                Request protected resource
            </button>
        </div>
    );
}
