import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useNavigate } from "react-router";
import { HttpResponse, http } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Header from "./Header";
import { useAuth } from "../../features/auth";
import API_BASE_URL from "../../shared/api/client";
import i18n from "../../shared/i18n";
import { server } from "../../test/mocks/server";

vi.mock("../../features/auth", () => ({ useAuth: vi.fn() }));

describe("Header", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        window.localStorage.removeItem("rezerv-theme");
        document.documentElement.classList.remove("dark");
    });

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
        expect(within(sidebar).getAllByText("Room Management")).toHaveLength(1);
        expect(within(sidebar).getByRole("link", { name: "My Hotels" }))
            .toHaveAttribute("href", "/my-hotels");
        expect(within(sidebar).getByRole("link", { name: "Add New Hotel" }))
            .toHaveAttribute("href", "/my-hotels/new");
        expect(within(sidebar).getByRole("link", { name: "Room Types" }))
            .toHaveAttribute("href", "/room-types");
        expect(within(sidebar).getByRole("link", { name: "Add Room Type" }))
            .toHaveAttribute("href", "/room-types/new");
        expect(sidebar.className).toContain("overflow-y-auto");
        expect(sidebar.className).toContain("pb-4");
        expect(within(sidebar).queryByRole("button", { name: "Sign Out" }))
            .not.toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Account menu for Account" }));
        const accountMenu = screen.getByRole("navigation", { name: "Account menu" });
        expect(within(accountMenu).getByRole("button", { name: "Sign Out" }))
            .toBeInTheDocument();
    });

    it("includes sidebar destinations in the authenticated mobile menu", () => {
        mockAuth({
            isAuthenticated: true,
            isHotelManager: true,
        });
        render(
            <MemoryRouter initialEntries={["/dashboard"]}>
                <Header />
            </MemoryRouter>
        );

        fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));

        const mobileNavigation = screen.getByRole("navigation", {
            name: "Mobile navigation",
        });
        expect(within(mobileNavigation).getByRole("link", { name: "Dashboard" }))
            .toHaveAttribute("href", "/dashboard");
        expect(within(mobileNavigation).getByRole("link", { name: "Room Types" }))
            .toHaveAttribute("href", "/room-types");
        expect(within(mobileNavigation).getByRole("link", { name: "Room Availability" }))
            .toHaveAttribute("href", "/room-availability");
        expect(within(mobileNavigation).getByRole("link", { name: "All Bookings" }))
            .toHaveAttribute("href", "/reservations");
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
        expect(notificationsLink.className).toContain(
            "bg-brand-subtle text-brand-primary",
        );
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
        expect(contactLink.className).toContain("after:bg-brand-primary");
        expect(screen.getByRole("link", { name: "FAQ" }))
            .toHaveAttribute("href", "/faq");
    });

    it("places the mobile menu toggle before the brand in the left header group", () => {
        mockAuth({});
        render(
            <MemoryRouter>
                <Header />
            </MemoryRouter>
        );

        const header = screen.getByRole("banner");
        const row = header.firstElementChild;
        const leftGroup = row?.firstElementChild;
        expect(leftGroup).toHaveClass("flex", "shrink-0");
        expect(leftGroup?.firstElementChild).toBe(
            screen.getByRole("button", { name: "Open navigation" }),
        );
        expect(leftGroup?.children[1]).toBe(
            screen.getByRole("link", { name: "Rezerv home" }),
        );
    });

    it("toggles and persists the selected color theme", async () => {
        mockAuth({});
        const user = userEvent.setup();
        render(
            <MemoryRouter>
                <Header />
            </MemoryRouter>
        );

        const themeToggle = screen.getByRole("button", {
            name: "Switch to dark mode",
        });
        expect(themeToggle).toHaveAttribute("aria-pressed", "false");

        await user.click(themeToggle);

        expect(document.documentElement).toHaveClass("dark");
        expect(window.localStorage.getItem("rezerv-theme")).toBe("dark");
        expect(
            screen.getByRole("button", { name: "Switch to light mode" }),
        ).toHaveAttribute("aria-pressed", "true");

        await user.click(
            screen.getByRole("button", { name: "Switch to light mode" }),
        );

        expect(document.documentElement).not.toHaveClass("dark");
        expect(window.localStorage.getItem("rezerv-theme")).toBe("light");
    });

    it("keeps Login and Register actions available in desktop and mobile navigation", async () => {
        mockAuth({});
        const user = userEvent.setup();
        render(
            <MemoryRouter>
                <Header />
            </MemoryRouter>
        );

        expect(screen.getByRole("link", { name: "Login" })).toHaveAttribute(
            "href",
            "/login",
        );
        expect(screen.getByRole("link", { name: "Register" })).toHaveAttribute(
            "href",
            "/register",
        );

        await user.click(screen.getByRole("button", { name: "Open navigation" }));
        const mobileNavigation = screen.getByRole("navigation", {
            name: "Mobile navigation",
        });
        expect(within(mobileNavigation).getByRole("link", { name: "Login" })).toHaveAttribute(
            "href",
            "/login",
        );
        expect(within(mobileNavigation).getByRole("link", { name: "Register" })).toHaveAttribute(
            "href",
            "/register",
        );
    });

    it("uses localized copy while authentication is loading", async () => {
        mockAuth({ isLoading: true });
        const user = userEvent.setup();
        render(
            <MemoryRouter>
                <Header />
            </MemoryRouter>
        );

        expect(screen.getByText("Loading...")).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Open navigation" }));
        expect(
            within(
                screen.getByRole("navigation", { name: "Mobile navigation" }),
            ).getByText("Checking session..."),
        ).toBeInTheDocument();
    });

    it.each([
        ["az", "Giriş", "Qeydiyyat", "Yüklənir...", "Sessiya yoxlanılır..."],
        ["tr", "Giriş Yap", "Kayıt Ol", "Yükleniyor...", "Oturum kontrol ediliyor..."],
        ["ru", "Войти", "Зарегистрироваться", "Загрузка...", "Проверка сеанса..."],
    ])(
        "translates auth and loading copy for %s",
        async (
            language,
            loginLabel,
            registerLabel,
            loadingLabel,
            checkingSessionLabel,
        ) => {
            const previousLanguage = i18n.language;
            await i18n.changeLanguage(language);

            try {
                mockAuth({});
                const user = userEvent.setup();
                const { unmount } = render(
                    <MemoryRouter>
                        <Header />
                    </MemoryRouter>
                );

                expect(screen.getByRole("link", { name: loginLabel })).toHaveAttribute(
                    "href",
                    "/login",
                );
                expect(
                    screen.getByRole("link", { name: registerLabel }),
                ).toHaveAttribute("href", "/register");

                unmount();
                mockAuth({ isLoading: true });
                render(
                    <MemoryRouter>
                        <Header />
                    </MemoryRouter>
                );
                expect(screen.getByText(loadingLabel)).toBeInTheDocument();

                await user.click(
                    screen.getByRole("button", { name: "Open navigation" }),
                );
                expect(
                    within(
                        screen.getByRole("navigation", {
                            name: "Mobile navigation",
                        }),
                    ).getByText(checkingSessionLabel),
                ).toBeInTheDocument();
            } finally {
                await i18n.changeLanguage(previousLanguage);
            }
        },
    );

    it("places mobile navigation next in keyboard order and restores focus on Escape", async () => {
        mockAuth({});
        const user = userEvent.setup();
        render(
            <MemoryRouter>
                <Header />
            </MemoryRouter>
        );

        const toggle = screen.getByRole("button", { name: "Open navigation" });
        await user.click(toggle);
        const firstLink = screen.getByRole("navigation", {
            name: "Mobile navigation",
        }).querySelector("a");

        expect(firstLink).not.toBeNull();
        await user.tab();
        expect(firstLink).toHaveFocus();

        await user.keyboard("{Escape}");
        expect(toggle).toHaveFocus();
        expect(
            screen.queryByRole("navigation", { name: "Mobile navigation" }),
        ).not.toBeInTheDocument();
    });

    it("closes the mobile menu after route changes outside its links", () => {
        mockAuth({});
        render(
            <MemoryRouter>
                <Header />
                <NavigateToAbout />
            </MemoryRouter>
        );

        fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
        expect(screen.getByRole("navigation", { name: "Mobile navigation" }))
            .toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Navigate to About" }));

        expect(screen.queryByRole("navigation", { name: "Mobile navigation" }))
            .not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Open navigation" }))
            .toHaveAttribute("aria-expanded", "false");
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
        expect(aboutLink.className).toContain("after:bg-brand-primary");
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
        expect(faqLink.className).toContain("after:bg-brand-primary");
    });

    it.each([
        ["/dashboard", "Dashboard"],
        ["/notifications", "Notifications"],
        ["/my-bookings", "My Bookings"],
        ["/my-favorites", "My Favorites"],
        ["/my-hotels", "My Hotels"],
        ["/profile", "My Profile"],
        ["/account-settings", "Account Settings"],
        ["/room-types/room-type-1/rooms/new", "Room Types"],
        ["/room-types/room-type-1/availability", "Room Availability"],
        ["/bookings/booking-1", "All Bookings"],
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
        expect(activeLink.className).toContain("bg-brand-subtle text-brand-primary");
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

function NavigateToAbout() {
    const navigate = useNavigate();

    return (
        <button type="button" onClick={() => navigate("/about")}>
            Navigate to About
        </button>
    );
}
