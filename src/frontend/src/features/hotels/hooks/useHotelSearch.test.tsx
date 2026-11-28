import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { searchHotels } from "../../../services/hotelService";
import type { Hotel, PaginatedResult } from "../../../types/hotel";
import { useHotelSearch } from "./useHotelSearch";

vi.mock("../../../services/hotelService", () => ({
    searchHotels: vi.fn(),
}));

interface PendingSearch {
    signal: AbortSignal | undefined;
    resolve: (result: PaginatedResult<Hotel>) => void;
}

const pendingSearches: PendingSearch[] = [];

describe("useHotelSearch", () => {
    beforeEach(() => {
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
