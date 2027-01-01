import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, delay, http } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import API_BASE_URL from "../../../shared/api/client";
import { createTestHotel } from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import HomePage from "./HomePage";
import type { Hotel, PaginatedResult } from "../../hotels";

describe("HomePage", () => {
    beforeEach(() => {
        window.history.replaceState(null, "", "/");
    });

    it("renders hotel cards with their location, rating, and description", async () => {
        const hotel = createTestHotel({
            name: "Alpine Lodge",
            city: "Chamonix",
            country: "France",
            starRating: 5,
            averageRating: 4.8,
            reviewCount: 12,
            description: "A mountain-side retreat.",
            primaryImageUrl: "/alpine.jpg",
        });
        mockHotelSearch(() => result([hotel]));

        renderWithProviders(<HomePage />);

        expect(await screen.findByRole("heading", { name: "Alpine Lodge" }))
            .toBeInTheDocument();
        expect(screen.getByText("Chamonix, France")).toBeInTheDocument();
        expect(screen.getByText("4.8")).toBeInTheDocument();
        expect(screen.getByText("A mountain-side retreat.")).toBeInTheDocument();
        expect(screen.getByRole("img", { name: "Alpine Lodge" }))
            .toHaveAttribute("src", expect.stringContaining("/alpine.jpg"));
    });

    it("shows a loading label until the hotel search completes", async () => {
        server.use(
            http.get(`${API_BASE_URL}/hotels/search`, async () => {
                await delay(80);
                return HttpResponse.json(result([
                    createTestHotel({ name: "Delayed Hotel" }),
                ]));
            })
        );

        renderWithProviders(<HomePage />);

        expect(screen.getByRole("button", { name: "Searching..." }))
            .toBeDisabled();
        expect(await screen.findByRole("heading", { name: "Delayed Hotel" }))
            .toBeInTheDocument();
    });

    it("uses the same field surface and border styles for search inputs and date pickers", async () => {
        mockHotelSearch(() => result([]));

        renderWithProviders(<HomePage />);

        const searchControls = [
            screen.getByPlaceholderText("Amalfi Coast, Italy"),
            screen.getByPlaceholderText("2 Guests · 1 Room"),
            screen.getByRole("button", { name: "Check-in" }),
            screen.getByRole("button", { name: "Check-out" }),
        ];

        for (const control of searchControls) {
            expect(control).toHaveClass("field-control");
            expect(control).not.toHaveClass("bg-background");
            expect(control).not.toHaveClass("border-border");
        }

        expect(searchControls[2]).toHaveTextContent("Select date");
        expect(searchControls[2].querySelector("span")).toHaveClass(
            "text-[color:var(--text-muted)]",
        );
        expect(await screen.findByText("No stays match those filters"))
            .toBeInTheDocument();
    });

    it("displays the API error when hotel search fails", async () => {
        server.use(
            http.get(`${API_BASE_URL}/hotels/search`, () =>
                HttpResponse.json(
                    { message: "Hotel search is unavailable." },
                    { status: 500 }
                )
            )
        );

        renderWithProviders(<HomePage />);

        expect(await screen.findByRole("alert"))
            .toHaveTextContent("Hotel search is unavailable.");
    });

    it("shows an empty state when the search returns no hotels", async () => {
        mockHotelSearch(() => result([]));

        renderWithProviders(<HomePage />);

        expect(await screen.findByText("No stays match those filters"))
            .toBeInTheDocument();
    });

    it("submits search text and filters to the API", async () => {
        Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
            configurable: true,
            value: () => undefined,
        });

        const requests: URL[] = [];
        server.use(
            http.get(`${API_BASE_URL}/hotels/search`, ({ request }) => {
                const url = new URL(request.url);
                requests.push(url);
                return HttpResponse.json(
                    url.searchParams.get("city") === "Paris"
                        ? result([
                            createTestHotel({ name: "Paris Hotel", city: "Paris" }),
                        ])
                        : result([])
                );
            })
        );
        const user = userEvent.setup();

        renderWithProviders(<HomePage />);

        await screen.findByText("No stays match those filters");
        await user.type(screen.getByPlaceholderText("Amalfi Coast, Italy"), "Paris");
        await user.type(screen.getByPlaceholderText("2 Guests · 1 Room"), "3");
        await user.click(screen.getByRole("button", { name: "Search Hotels" }));

        expect(await screen.findByRole("heading", { name: "Paris Hotel" }))
            .toBeInTheDocument();
        const searchRequest = requests.find(
            (request) => request.searchParams.get("city") === "Paris"
        );
        expect(searchRequest).toBeDefined();
        expect(searchRequest?.searchParams.get("numberOfGuests")).toBe("3");
        expect(searchRequest?.searchParams.get("page")).toBe("1");
    });

    it("labels featured filters by the star rating sent to search", async () => {
        const requestedStarRatings: string[] = [];
        server.use(
            http.get(`${API_BASE_URL}/hotels/search`, ({ request }) => {
                const rating = new URL(request.url).searchParams.get("starRating");
                if (rating) requestedStarRatings.push(rating);
                return HttpResponse.json(result([]));
            }),
        );
        const user = userEvent.setup();

        renderWithProviders(<HomePage />);

        await screen.findByText("No stays match those filters");
        await user.click(screen.getByRole("button", { name: "4-star hotels" }));
        await waitFor(() => expect(requestedStarRatings).toContain("4"));
        await user.click(screen.getByRole("button", { name: "5-star hotels" }));
        await waitFor(() => expect(requestedStarRatings).toContain("5"));
        expect(screen.getByRole("button", { name: "5-star hotels" }))
            .toHaveAttribute("aria-pressed", "true");
    });

    it("labels homepage quick filters by the ratings they actually apply", async () => {
        const requests: URL[] = [];
        server.use(
            http.get(`${API_BASE_URL}/hotels/search`, ({ request }) => {
                requests.push(new URL(request.url));
                return HttpResponse.json(result([]));
            }),
        );
        const user = userEvent.setup();

        renderWithProviders(<HomePage />);

        await screen.findByText("No stays match those filters");
        await user.click(screen.getByRole("button", { name: "Guest rating 4+" }));
        await user.click(screen.getByRole("button", { name: "Search Hotels" }));
        await waitFor(() =>
            expect(requests.some((request) =>
                request.searchParams.get("minimumAverageRating") === "4",
            )).toBe(true),
        );

        await user.click(screen.getByRole("button", { name: "5-star rating" }));
        expect(screen.getByRole("button", { name: "5-star rating" }))
            .toHaveAttribute("aria-pressed", "true");
        await user.click(screen.getByRole("button", { name: "Search Hotels" }));
        await waitFor(() =>
            expect(requests.some((request) =>
                request.searchParams.get("starRating") === "5" &&
                !request.searchParams.has("minimumAverageRating"),
            )).toBe(true),
        );
    });

    it("navigates between result pages", async () => {
        server.use(
            http.get(`${API_BASE_URL}/hotels/search`, ({ request }) => {
                const page = Number(new URL(request.url).searchParams.get("page"));
                return HttpResponse.json(result([
                    createTestHotel({
                        id: `page-${page}`,
                        name: `Hotel on page ${page}`,
                    }),
                ], page, 2));
            })
        );
        const user = userEvent.setup();

        renderWithProviders(<HomePage />);

        expect(await screen.findByRole("heading", {
            name: "Hotel on page 1",
        })).toBeInTheDocument();
        expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();

        await user.click(screen.getByRole("button", { name: "Next" }));

        expect(await screen.findByRole("heading", {
            name: "Hotel on page 2",
        })).toBeInTheDocument();
        expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
    });

    it("restores a shared URL search and updates it after submit", async () => {
        window.history.replaceState(
            null,
            "",
            "/?city=Paris&country=France&guests=2&page=1",
        );
        server.use(
            http.get(`${API_BASE_URL}/hotels/search`, ({ request }) => {
                const url = new URL(request.url);
                return HttpResponse.json(result([
                    createTestHotel({
                        name: url.searchParams.get("city") === "Paris"
                            ? "Shared Paris Hotel"
                            : "Updated Hotel",
                        city: url.searchParams.get("city") ?? "",
                    }),
                ]));
            }),
        );
        const user = userEvent.setup();

        renderWithProviders(<HomePage />);

        expect(await screen.findByRole("heading", { name: "Shared Paris Hotel" }))
            .toBeInTheDocument();
        expect(screen.getByPlaceholderText("Amalfi Coast, Italy"))
            .toHaveValue("Paris");

        await user.clear(screen.getByPlaceholderText("Amalfi Coast, Italy"));
        await user.type(screen.getByPlaceholderText("Amalfi Coast, Italy"), "Rome");
        await user.click(screen.getByRole("button", { name: "Search Hotels" }));

        expect(await screen.findByRole("heading", { name: "Updated Hotel" }))
            .toBeInTheDocument();
        expect(new URL(window.location.href).searchParams.get("city"))
            .toBe("Rome");
    });
});

function mockHotelSearch(
    createResult: (request: Request) => PaginatedResult<Hotel>
) {
    server.use(
        http.get(`${API_BASE_URL}/hotels/search`, ({ request }) =>
            HttpResponse.json(createResult(request))
        )
    );
}

function result(
    items: Hotel[],
    page = 1,
    totalPages = 1
): PaginatedResult<Hotel> {
    return {
        items,
        page,
        pageSize: 12,
        totalCount: items.length,
        totalPages,
    };
}
