import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Navbar from "./Navbar";
import { useAuth } from "../features/auth/hooks/useAuth";

vi.mock("../features/auth/hooks/useAuth", () => ({ useAuth: vi.fn() }));

describe("Navbar", () => {
    beforeEach(() => vi.clearAllMocks());

    it("shows links appropriate to the authenticated customer role", () => {
        mockAuth({
            isAuthenticated: true,
            isCustomer: true,
        });
        render(
            <MemoryRouter>
                <Navbar />
            </MemoryRouter>
        );

        expect(screen.getByRole("link", { name: "My Bookings" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "My Favorites" })).toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "My Hotels" })).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Logout" })).toBeInTheDocument();
    });

    it("reports logout failures and stays on the current page", async () => {
        mockAuth({
            isAuthenticated: true,
            logout: vi.fn().mockRejectedValue(new Error("Logout unavailable.")),
        });
        render(
            <MemoryRouter>
                <Navbar />
            </MemoryRouter>
        );

        fireEvent.click(screen.getByRole("button", { name: "Logout" }));

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Logout unavailable."
        );
    });
});

function mockAuth(overrides: Partial<ReturnType<typeof useAuth>>) {
    vi.mocked(useAuth).mockReturnValue({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        isAdmin: false,
        isHotelManager: false,
        isCustomer: false,
        login: vi.fn(),
        logout: vi.fn().mockResolvedValue(undefined),
        ...overrides,
    });
}
