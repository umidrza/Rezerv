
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

export function useHotelSearch() {
    const [filters, setFilters] = useState<SearchFilters>(initialFilters);

    const [hotels, setHotels] = useState<Hotel[]>([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [totalCount, setTotalCount] = useState(0);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const requestIdRef = useRef(0);
    const activeControllerRef = useRef<AbortController | null>(null);
    const filtersRef = useRef<SearchFilters>(initialFilters);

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

    useEffect(() => () => {
        requestIdRef.current += 1;
        activeControllerRef.current?.abort();
    }, []);

    const loadHotels = useCallback(async (
        pageNumber: number,
        signal?: AbortSignal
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
    }, []);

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
