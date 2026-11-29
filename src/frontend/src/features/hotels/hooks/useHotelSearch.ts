
import { useCallback, useEffect, useRef, useState } from "react";

import { searchHotels } from "../../../services/hotelService";
import type { Hotel } from "../../../types/hotel";

export interface SearchFilters {
    city: string;
    country: string;
    checkIn: string;
    checkOut: string;
    guests: string;
    starRating: string;
    minimumAverageRating: string;
    sortBy: string;
}

const initialFilters: SearchFilters = {
    city: "",
    country: "",
    checkIn: "",
    checkOut: "",
    guests: "",
    starRating: "",
    minimumAverageRating: "",
    sortBy: "Name",
};

function filtersFromSearchParams(params: URLSearchParams): SearchFilters {
    return {
        city: params.get("city") ?? "",
        country: params.get("country") ?? "",
        checkIn: params.get("checkIn") ?? "",
        checkOut: params.get("checkOut") ?? "",
        guests: params.get("guests") ?? "",
        starRating: params.get("starRating") ?? "",
        minimumAverageRating: params.get("minimumAverageRating") ?? "",
        sortBy: params.get("sortBy") || "Name",
    };
}

function pageFromSearchParams(params: URLSearchParams): number {
    const page = Number(params.get("page"));
    return Number.isInteger(page) && page > 0 ? page : 1;
}

function searchParamsFromFilters(
    filters: SearchFilters,
    pageNumber: number,
): URLSearchParams {
    const params = new URLSearchParams();

    const entries: Array<[keyof SearchFilters, string]> = [
        ["city", filters.city],
        ["country", filters.country],
        ["checkIn", filters.checkIn],
        ["checkOut", filters.checkOut],
        ["guests", filters.guests],
        ["starRating", filters.starRating],
        ["minimumAverageRating", filters.minimumAverageRating],
        ["sortBy", filters.sortBy],
    ];

    entries.forEach(([key, value]) => {
        if (value) params.set(key, value);
    });

    if (pageNumber > 1) params.set("page", String(pageNumber));
    return params;
}

export function useHotelSearch() {
    const initialUrlState = useRef({
        filters: typeof window === "undefined"
            ? initialFilters
            : filtersFromSearchParams(new URLSearchParams(window.location.search)),
        page: typeof window === "undefined"
            ? 1
            : pageFromSearchParams(new URLSearchParams(window.location.search)),
    });
    const [filters, setFilters] = useState<SearchFilters>(
        initialUrlState.current.filters,
    );

    const [hotels, setHotels] = useState<Hotel[]>([]);
    const [page, setPage] = useState(initialUrlState.current.page);
    const [totalPages, setTotalPages] = useState(0);
    const [totalCount, setTotalCount] = useState(0);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const requestIdRef = useRef(0);
    const activeControllerRef = useRef<AbortController | null>(null);
    const filtersRef = useRef<SearchFilters>(initialUrlState.current.filters);

    const updateFilter = useCallback(
        <K extends keyof SearchFilters>(
            key: K,
            value: SearchFilters[K],
        ) => {
            const nextFilters = {
                ...filtersRef.current,
                [key]: value,
            };
            filtersRef.current = nextFilters;
            setFilters(nextFilters);
        },
        [],
    );

    const setCity = (value: string) => updateFilter("city", value);
    const setCountry = (value: string) => updateFilter("country", value);
    const setCheckIn = (value: string) => updateFilter("checkIn", value);
    const setCheckOut = (value: string) => updateFilter("checkOut", value);
    const setGuests = (value: string) => updateFilter("guests", value);
    const setStarRating = (value: string) => updateFilter("starRating", value);
    const setMinimumAverageRating = (value: string) =>
        updateFilter("minimumAverageRating", value);
    const setSortBy = (value: string) => updateFilter("sortBy", value);

    const syncSearchUrl = useCallback((
        pageNumber: number,
        historyMode: "push" | "replace",
    ) => {
        if (typeof window === "undefined") return;

        const params = searchParamsFromFilters(
            filtersRef.current,
            pageNumber,
        );
        const search = params.toString();
        const url = `${window.location.pathname}${search ? `?${search}` : ""}${window.location.hash}`;

        if (historyMode === "push") {
            window.history.pushState(null, "", url);
        } else {
            window.history.replaceState(null, "", url);
        }
    }, []);

    useEffect(() => () => {
        requestIdRef.current += 1;
        activeControllerRef.current?.abort();
    }, []);

    const loadHotels = useCallback(async (
        pageNumber: number,
        signal?: AbortSignal,
        historyMode: "push" | "replace" = "replace",
    ) => {
        activeControllerRef.current?.abort();

        const controller = new AbortController();
        activeControllerRef.current = controller;

        const abortFromCaller = () => controller.abort();
        if (signal?.aborted) {
            controller.abort();
        } else {
            signal?.addEventListener("abort", abortFromCaller, { once: true });
        }

        const requestId = ++requestIdRef.current;
        const filters = filtersRef.current;
        syncSearchUrl(pageNumber, historyMode);
        setLoading(true);
        setError("");

        try {
            const result = await searchHotels({
                city: filters.city || undefined,
                country: filters.country || undefined,
                checkIn: filters.checkIn || undefined,
                checkOut: filters.checkOut || undefined,
                numberOfGuests: filters.guests
                    ? Number(filters.guests)
                    : undefined,
                starRating: filters.starRating
                    ? Number(filters.starRating)
                    : undefined,
                minimumAverageRating: filters.minimumAverageRating
                    ? Number(filters.minimumAverageRating)
                    : undefined,
                sortBy: filters.sortBy,
                sortDescending: true,
                page: pageNumber,
            }, controller.signal);

            if (controller.signal.aborted || requestId !== requestIdRef.current) return;
            setHotels(result.items);
            setTotalPages(result.totalPages);
            setTotalCount(result.totalCount);
            setPage(pageNumber);
        } catch (err) {
            if (
                controller.signal.aborted ||
                (err instanceof Error && err.name === "AbortError") ||
                requestId !== requestIdRef.current
            ) {
                return;
            }

            setError(
                err instanceof Error ? err.message : "Something went wrong."
            );
            setHotels([]);
            setTotalPages(0);
            setTotalCount(0);
        } finally {
            signal?.removeEventListener("abort", abortFromCaller);
            if (activeControllerRef.current === controller) {
                activeControllerRef.current = null;
            }

            if (requestId === requestIdRef.current) {
                setLoading(false);
            }
        }
    }, [syncSearchUrl]);

    useEffect(() => {
        function handlePopState() {
            const params = new URLSearchParams(window.location.search);
            const nextFilters = filtersFromSearchParams(params);
            const nextPage = pageFromSearchParams(params);

            filtersRef.current = nextFilters;
            setFilters(nextFilters);
            setPage(nextPage);
            void loadHotels(nextPage, undefined, "replace");
        }

        window.addEventListener("popstate", handlePopState);
        return () => window.removeEventListener("popstate", handlePopState);
    }, [loadHotels]);

    return {
        ...filters,
        setCity,
        setCountry,
        setCheckIn,
        setCheckOut,
        setGuests,
        setStarRating,
        setMinimumAverageRating,
        setSortBy,
        hotels,
        page,
        totalPages,
        totalCount,
        loading,
        error,
        loadHotels,
    };
}
