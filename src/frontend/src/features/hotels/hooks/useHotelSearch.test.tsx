import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { searchHotels } from "../api/hotelService";
import type { Hotel, PaginatedResult } from "../types/hotel";
import { useHotelSearch } from "./useHotelSearch";

vi.mock("../api/hotelService", () => ({
    searchHotels: vi.fn(),
}));

interface PendingSearch {
    signal: AbortSignal | undefined;
    resolve: (result: PaginatedResult<Hotel>) => void;
}

const pendingSearches: PendingSearch[] = [];

describe("useHotelSearch", () => {
    beforeEach(() => {
        window.history.replaceState(null, "", "/hotels");
        pendingSearches.length = 0;
        vi.mocked(searchHotels).mockReset();
        vi.mocked(searchHotels).mockImplementation((_params, signal) =>
            new Promise<PaginatedResult<Hotel>>((resolve) => {
                pendingSearches.push({ signal, resolve });
            }),
        );
    });

    it("aborts an older search and ignores its stale response", async () => {
        const { result } = renderHook(() => useHotelSearch());
        let firstRequest!: Promise<void>;
        let secondRequest!: Promise<void>;

        act(() => {
            result.current.setCity("Paris");
            firstRequest = result.current.loadHotels(1);
        });
        act(() => {
            result.current.setCity("Rome");
            secondRequest = result.current.loadHotels(1);
        });

        expect(pendingSearches[0].signal?.aborted).toBe(true);

        await act(async () => {
            pendingSearches[1].resolve(createResult("rome"));
            await secondRequest;
        });
        await act(async () => {
            pendingSearches[0].resolve(createResult("paris"));
            await firstRequest;
        });

        expect(result.current.hotels.map((hotel) => hotel.id)).toEqual(["rome"]);
        expect(result.current.city).toBe("Rome");
        expect(result.current.error).toBe("");
        expect(result.current.loading).toBe(false);
    });

    it("aborts an in-flight search when the hook unmounts", async () => {
        const { result, unmount } = renderHook(() => useHotelSearch());
        let request!: Promise<void>;

        act(() => {
            request = result.current.loadHotels(1);
        });

        unmount();
        expect(pendingSearches[0].signal?.aborted).toBe(true);

        pendingSearches[0].resolve(createResult("stale"));
        await request;
    });

    it("maps active filters to the search request and records the page", async () => {
        const { result } = renderHook(() => useHotelSearch());
        let request!: Promise<void>;

        act(() => {
            result.current.setCity("Paris");
            result.current.setCountry("France");
            result.current.setGuests("3");
            result.current.setStarRating("4");
            result.current.setMinimumAverageRating("4.5");
            result.current.setCheckIn("2035-05-10");
            result.current.setCheckOut("2035-05-12");
            request = result.current.loadHotels(2);
        });

        expect(searchHotels).toHaveBeenCalledWith(
            {
                city: "Paris",
                country: "France",
                checkIn: "2035-05-10",
                checkOut: "2035-05-12",
                numberOfGuests: 3,
                starRating: 4,
                minimumAverageRating: 4.5,
                sortBy: "Name",
                sortDescending: true,
                page: 2,
            },
            expect.any(AbortSignal)
        );

        await act(async () => {
            pendingSearches[0].resolve(createResult("filtered"));
            await request;
        });

        expect(result.current.page).toBe(2);
        expect(result.current.totalPages).toBe(1);
        expect(result.current.totalCount).toBe(1);
        expect(result.current.hotels.map((hotel) => hotel.id)).toEqual([
            "filtered",
        ]);
    });

    it("stores all filter fields in one typed state and updates them independently", () => {
        const { result } = renderHook(() => useHotelSearch());

        act(() => {
            result.current.setCity("Paris");
            result.current.setCountry("France");
            result.current.setCheckIn("2035-05-10");
            result.current.setCheckOut("2035-05-12");
            result.current.setGuests("3");
            result.current.setStarRating("4");
            result.current.setMinimumAverageRating("4.5");
            result.current.setSortBy("AverageRating");
        });

        expect(result.current.city).toBe("Paris");
        expect(result.current.country).toBe("France");
        expect(result.current.checkIn).toBe("2035-05-10");
        expect(result.current.checkOut).toBe("2035-05-12");
        expect(result.current.guests).toBe("3");
        expect(result.current.starRating).toBe("4");
        expect(result.current.minimumAverageRating).toBe("4.5");
        expect(result.current.sortBy).toBe("AverageRating");
    });

    it("restores filters and page from the URL on initial render", () => {
        window.history.replaceState(
            null,
            "",
            "/hotels?city=Paris&country=France&guests=3&starRating=4&minimumAverageRating=4.5&checkIn=2035-05-10&checkOut=2035-05-12&sortBy=AverageRating&page=3",
        );

        const { result } = renderHook(() => useHotelSearch());

        expect(result.current.city).toBe("Paris");
        expect(result.current.country).toBe("France");
        expect(result.current.guests).toBe("3");
        expect(result.current.starRating).toBe("4");
        expect(result.current.minimumAverageRating).toBe("4.5");
        expect(result.current.checkIn).toBe("2035-05-10");
        expect(result.current.checkOut).toBe("2035-05-12");
        expect(result.current.sortBy).toBe("AverageRating");
        expect(result.current.page).toBe(3);
    });

    it("writes submitted filters and page to browser history", async () => {
        const { result } = renderHook(() => useHotelSearch());
        let request!: Promise<void>;

        act(() => {
            result.current.setCity("Rome");
            result.current.setCountry("Italy");
            result.current.setSortBy("StarRating");
            request = result.current.loadHotels(2, undefined, "push");
        });

        const url = new URL(window.location.href);
        expect(url.searchParams.get("city")).toBe("Rome");
        expect(url.searchParams.get("country")).toBe("Italy");
        expect(url.searchParams.get("sortBy")).toBe("StarRating");
        expect(url.searchParams.get("page")).toBe("2");

        await act(async () => {
            pendingSearches[0].resolve(createResult("rome"));
            await request;
        });
    });

    it("restores URL state and searches again on browser back/forward", async () => {
        window.history.replaceState(null, "", "/hotels?city=Paris&page=1");
        const { result } = renderHook(() => useHotelSearch());
        let request!: Promise<void>;

        act(() => {
            request = result.current.loadHotels(1);
        });
        await act(async () => {
            pendingSearches[0].resolve(createResult("paris"));
            await request;
        });

        act(() => {
            window.history.pushState(null, "", "/hotels?city=Rome&page=2");
            window.dispatchEvent(new PopStateEvent("popstate"));
        });

        expect(result.current.city).toBe("Rome");
        expect(result.current.page).toBe(2);
        expect(pendingSearches).toHaveLength(2);
        await act(async () => {
            pendingSearches[1].resolve(createResult("rome"));
        });
    });

    it("clears search results and reports non-abort failures", async () => {
        vi.mocked(searchHotels).mockRejectedValue(new Error("Search failed."));
        const { result } = renderHook(() => useHotelSearch());
        let request!: Promise<void>;

        act(() => {
            request = result.current.loadHotels(1);
        });
        await act(async () => request);

        expect(result.current.error).toBe("Search failed.");
        expect(result.current.hotels).toEqual([]);
        expect(result.current.totalPages).toBe(0);
        expect(result.current.loading).toBe(false);
    });
});

function createResult(id: string): PaginatedResult<Hotel> {
    return {
        items: [
            {
                id,
                name: `Hotel ${id}`,
                description: "",
                address: "",
                city: "",
                country: "",
                starRating: 3,
                hotelType: "Hotel",
                contactEmail: "",
                contactPhone: "",
                seoTitle: "",
                seoDescription: "",
                checkInTime: "",
                checkOutTime: "",
                cancellationPolicy: "",
                houseRules: "",
                facilities: [],
                updatedAt: "2026-12-01T12:00:00Z",
                primaryImageId: null,
                primaryImageUrl: null,
                isActive: true,
                averageRating: 0,
                reviewCount: 0,
            },
        ],
        page: 1,
        pageSize: 12,
        totalCount: 1,
        totalPages: 1,
    };
}
