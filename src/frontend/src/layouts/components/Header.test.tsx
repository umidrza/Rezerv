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
        expect(screen.getByRole("link", { name: "Explore Hotels" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Help & Support" })).toHaveAttribute(
            "href",
            "/support",
        );
        expect(screen.getAllByRole("link", { name: "Notifications" }).length).toBeGreaterThan(0);
        expect(screen.queryByRole("link", { name: "My Hotels" })).not.toBeInTheDocument();
        const accountButton = screen.getByRole("button", { name: "Account menu for Account" });
        expect(accountButton).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Sign Out" })).not.toBeInTheDocument();

        fireEvent.click(accountButton);
        const accountMenu = screen.getByRole("navigation", { name: "Account menu" });
        expect(within(accountMenu).getByRole("link", { name: "Dashboard" }))
            .toHaveAttribute("href", "/dashboard");
    });

    it("groups manager navigation and exposes hotel registration", () => {
        mockAuth({
            isAuthenticated: true,
            isHotelManager: true,
        });
        render(
            <MemoryRouter initialEntries={["/dashboard"]}>
                <Header />
            </MemoryRouter>
        );

        const sidebar = screen.getByRole("navigation", {
            name: "Authenticated navigation",
        });
        expect(within(sidebar).getByText("Overview")).toBeInTheDocument();
        expect(within(sidebar).getByText("Hotel Management")).toBeInTheDocument();
        expect(within(sidebar).getByText("Account")).toBeInTheDocument();
        expect(within(sidebar).getByRole("link", { name: "My Hotels" }))
            .toHaveAttribute("href", "/my-hotels");
        expect(within(sidebar).getByRole("link", { name: "Add New Hotel" }))
            .toHaveAttribute("href", "/my-hotels/new");
        expect(within(sidebar).getByRole("link", { name: "Room Types" }))
            .toHaveAttribute("href", "/room-types");
        expect(within(sidebar).getByRole("link", { name: "Add Room Type" }))
            .toHaveAttribute("href", "/room-types/new");
    });

    it("exposes the hotel registration review queue to administrators", () => {
        mockAuth({
            isAuthenticated: true,
            isAdmin: true,
        });
        render(
            <MemoryRouter initialEntries={["/hotel-registrations"]}>
                <Header />
            </MemoryRouter>
        );

        const sidebar = screen.getByRole("navigation", {
            name: "Authenticated navigation",
        });
        expect(within(sidebar).getByRole("link", { name: "Hotel Registrations" }))
            .toHaveAttribute("href", "/hotel-registrations");
        expect(within(sidebar).getByRole("link", { name: "Hotel Registrations" }))
            .toHaveAttribute("aria-current", "page");
    });

    it("shows notifications and an expandable named account menu on authenticated public pages", () => {
        mockAuth({
            isAuthenticated: true,
            isCustomer: true,
            user: {
                id: "customer-1",
                email: "customer@example.com",
                name: "Jordan Lee",
                roles: ["Customer"],
            },
        });
        render(
            <MemoryRouter initialEntries={["/about"]}>
                <Header />
            </MemoryRouter>
        );

        expect(screen.getAllByRole("link", { name: "Notifications" }).length).toBeGreaterThan(0);
        const accountButton = screen.getByRole("button", {
            name: "Account menu for Jordan Lee",
        });
        expect(accountButton).toHaveAttribute("aria-expanded", "false");

        fireEvent.click(accountButton);

        const accountMenu = screen.getByRole("navigation", {
            name: "Account menu",
        });
        expect(accountButton).toHaveAttribute("aria-expanded", "true");
        expect(
            within(accountMenu).getByRole("link", { name: "My Profile" }),
        ).toHaveAttribute("href", "/profile");
        expect(
            within(accountMenu).getByRole("link", { name: "Account Settings" }),
        ).toHaveAttribute("href", "/account-settings");
        expect(
            within(accountMenu).getByRole("button", { name: "Sign Out" }),
        ).toBeInTheDocument();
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

    it("highlights About and links to the About page", () => {
        mockAuth({});
        render(
            <MemoryRouter initialEntries={["/about"]}>
                <Header />
            </MemoryRouter>
        );

        const aboutLink = screen.getByRole("link", { name: "About" });
        expect(aboutLink).toHaveAttribute("href", "/about");
        expect(aboutLink).toHaveAttribute("aria-current", "page");
        expect(aboutLink.className).toContain("after:bg-[#c84b09]");
    });

    it("links to Help & Support from the public header", () => {
        mockAuth({});
        render(
            <MemoryRouter initialEntries={["/support"]}>
                <Header />
            </MemoryRouter>
        );

        const supportLink = screen.getByRole("link", { name: "Help & Support" });
        expect(supportLink).toHaveAttribute("href", "/support");
        expect(supportLink).toHaveAttribute("aria-current", "page");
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

        fireEvent.click(screen.getByRole("button", { name: "Account menu for Account" }));
        fireEvent.click(screen.getByRole("button", { name: "Sign Out" }));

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
