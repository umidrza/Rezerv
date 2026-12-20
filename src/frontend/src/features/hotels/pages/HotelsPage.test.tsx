import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, delay, http } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import API_BASE_URL from "../../../services/api";
import { createTestHotel } from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import HotelsPage from "./HotelsPage";
import type { Hotel, PaginatedResult } from "../../../types/hotel";

describe("HotelsPage", () => {
    beforeEach(() => {
        window.history.replaceState(null, "", "/hotels");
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

        renderWithProviders(<HotelsPage />);

        expect(await screen.findByRole("heading", { name: "Alpine Lodge" }))
            .toBeInTheDocument();
        expect(screen.getByText("Chamonix, France")).toBeInTheDocument();
        expect(screen.getByText("4.8")).toBeInTheDocument();
        expect(screen.getByText("12 guest reviews")).toBeInTheDocument();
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

        renderWithProviders(<HotelsPage />);

        expect(screen.getByRole("button", { name: "Searching..." }))
            .toBeDisabled();
        expect(await screen.findByRole("heading", { name: "Delayed Hotel" }))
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

        renderWithProviders(<HotelsPage />);

        expect(await screen.findByRole("alert"))
            .toHaveTextContent("Hotel search is unavailable.");
    });

    it("shows an empty state when the search returns no hotels", async () => {
        mockHotelSearch(() => result([]));

        renderWithProviders(<HotelsPage />);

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

        renderWithProviders(<HotelsPage />);

        await screen.findByText("No stays match those filters");
        await user.type(screen.getByPlaceholderText("Where are you going?"), "Paris");
        await user.click(screen.getByRole("button", { name: "Advanced filters" }));
        await user.type(screen.getByPlaceholderText("Any country"), "France");
        await user.type(screen.getByPlaceholderText("Number of guests"), "3");
        const [starRating, minimumRating, sortBy] = screen.getAllByRole("combobox");
        await user.selectOptions(starRating, "4");
        await user.selectOptions(minimumRating, "4.5");
        await user.selectOptions(sortBy, "AverageRating");
        await user.click(screen.getByRole("button", { name: "Search stays" }));

        expect(await screen.findByRole("heading", { name: "Paris Hotel" }))
            .toBeInTheDocument();
        const searchRequest = requests.find(
            (request) => request.searchParams.get("city") === "Paris"
        );
        expect(searchRequest).toBeDefined();
        expect(searchRequest?.searchParams.get("country")).toBe("France");
        expect(searchRequest?.searchParams.get("numberOfGuests")).toBe("3");
        expect(searchRequest?.searchParams.get("starRating")).toBe("4");
        expect(searchRequest?.searchParams.get("minimumAverageRating")).toBe("4.5");
        expect(searchRequest?.searchParams.get("sortBy")).toBe("AverageRating");
        expect(searchRequest?.searchParams.get("page")).toBe("1");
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

        renderWithProviders(<HotelsPage />);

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
            "/hotels?city=Paris&country=France&guests=2&page=1",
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

        renderWithProviders(<HotelsPage />);

        expect(await screen.findByRole("heading", { name: "Shared Paris Hotel" }))
            .toBeInTheDocument();
        expect(screen.getByPlaceholderText("Where are you going?"))
            .toHaveValue("Paris");

        await user.clear(screen.getByPlaceholderText("Where are you going?"));
        await user.type(screen.getByPlaceholderText("Where are you going?"), "Rome");
        await user.click(screen.getByRole("button", { name: "Search stays" }));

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
