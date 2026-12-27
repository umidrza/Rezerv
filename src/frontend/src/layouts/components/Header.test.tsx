import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { HttpResponse, http } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Header from "./Header";
import { useAuth } from "../../features/auth";
import API_BASE_URL from "../../shared/api/client";
import { server } from "../../test/mocks/server";

vi.mock("../../features/auth", () => ({ useAuth: vi.fn() }));

describe("Header", () => {
    beforeEach(() => vi.clearAllMocks());

    it("shows links appropriate to the authenticated customer role", () => {
        mockAuth({
            isAuthenticated: true,
            isCustomer: true,
        });
        render(
            <MemoryRouter>
                <Header />
            </MemoryRouter>
        );

        expect(screen.getByRole("link", { name: "My Bookings" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "My Favorites" })).toBeInTheDocument();
        expect(screen.getAllByRole("link", { name: "Notifications" }).length).toBeGreaterThan(0);
        expect(screen.queryByRole("link", { name: "My Hotels" })).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Logout" })).toBeInTheDocument();
    });

    it("highlights the notifications route and exposes its unread count", async () => {
        server.use(
            http.get(`${API_BASE_URL}/notifications/unread-count`, () =>
                HttpResponse.json({ unreadCount: 2 }),
            ),
        );
        mockAuth({
            isAuthenticated: true,
            isCustomer: true,
        });
        render(
            <MemoryRouter initialEntries={["/notifications"]}>
                <Header />
            </MemoryRouter>
        );

        const notificationsLink = screen.getAllByRole("link", { name: "Notifications" })
            .find((link) => link.getAttribute("aria-current") === "page");
        expect(notificationsLink).toBeDefined();
        if (!notificationsLink) return;
        expect(notificationsLink).toHaveAttribute("aria-current", "page");
        expect(notificationsLink.className).toContain("bg-[#fff7ed] text-[#c84b09]");
        expect(await within(notificationsLink).findByText("2")).toBeInTheDocument();
        expect(screen.getByRole("banner").className).not.toContain("lg:hidden");
    });

    it("highlights the public Contact route and keeps the FAQ link available", () => {
        mockAuth({});
        render(
            <MemoryRouter initialEntries={["/contact"]}>
                <Header />
            </MemoryRouter>
        );

        const contactLink = screen.getByRole("link", { name: "Contact" });
        expect(contactLink).toHaveAttribute("href", "/contact");
        expect(contactLink).toHaveAttribute("aria-current", "page");
        expect(contactLink.className).toContain("after:bg-[#c84b09]");
        expect(screen.getByRole("link", { name: "FAQ" }))
            .toHaveAttribute("href", "/faq");
    });

    it("highlights About Us and links to the About page", () => {
        mockAuth({});
        render(
            <MemoryRouter initialEntries={["/about"]}>
                <Header />
            </MemoryRouter>
        );

        const aboutLink = screen.getByRole("link", { name: "About Us" });
        expect(aboutLink).toHaveAttribute("href", "/about");
        expect(aboutLink).toHaveAttribute("aria-current", "page");
        expect(aboutLink.className).toContain("after:bg-[#c84b09]");
    });

    it("highlights FAQ and links to the FAQ page", () => {
        mockAuth({});
        render(
            <MemoryRouter initialEntries={["/faq"]}>
                <Header />
            </MemoryRouter>
        );

        const faqLink = screen.getByRole("link", { name: "FAQ" });
        expect(faqLink).toHaveAttribute("href", "/faq");
        expect(faqLink).toHaveAttribute("aria-current", "page");
        expect(faqLink.className).toContain("after:bg-[#c84b09]");
    });

    it.each([
        ["/dashboard", "Dashboard"],
        ["/notifications", "Notifications"],
        ["/my-bookings", "My Bookings"],
        ["/my-favorites", "My Favorites"],
        ["/my-hotels", "My Hotels"],
        ["/profile", "My Profile"],
        ["/account-settings", "Account Settings"],
    ])("uses the same sidebar style on %s", (path, label) => {
        mockAuth({
            isAuthenticated: true,
            isCustomer: true,
            isHotelManager: true,
        });
        render(
            <MemoryRouter initialEntries={[path]}>
                <Header />
            </MemoryRouter>
        );

        const sidebar = screen.getByRole("navigation", {
            name: "Authenticated navigation",
        });
        expect(sidebar.parentElement?.className).toContain("w-60");

        const activeLink = within(sidebar).getByRole("link", { name: label });
        expect(activeLink).toHaveAttribute("aria-current", "page");
        expect(activeLink.className).toContain("bg-[#fff7ed] text-[#c84b09]");
    });

    it("reports logout failures and stays on the current page", async () => {
        mockAuth({
            isAuthenticated: true,
            logout: vi.fn().mockRejectedValue(new Error("Logout unavailable.")),
        });
        render(
            <MemoryRouter>
                <Header />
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
        updateName: vi.fn(),
        clearSession: vi.fn(),
        logout: vi.fn().mockResolvedValue(undefined),
        ...overrides,
    });
}
