
import { useCallback, useEffect, useRef, useState } from "react";

import { searchHotels } from "../../../services/hotelService";
import type { Hotel } from "../../../types/hotel";

export function useHotelSearch() {
    const [city, setCityState] = useState("");
    const [country, setCountryState] = useState("");
    const [checkIn, setCheckInState] = useState("");
    const [checkOut, setCheckOutState] = useState("");
    const [guests, setGuestsState] = useState("");
    const [starRating, setStarRatingState] = useState("");
    const [minimumAverageRating, setMinimumAverageRatingState] = useState("");
    const [sortBy, setSortByState] = useState("Name");

    const [hotels, setHotels] = useState<Hotel[]>([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [totalCount, setTotalCount] = useState(0);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const requestIdRef = useRef(0);
    const activeControllerRef = useRef<AbortController | null>(null);
    const filtersRef = useRef({
        city,
        country,
        checkIn,
        checkOut,
        guests,
        starRating,
        minimumAverageRating,
        sortBy,
    });

    const setCity = (value: string) => {
        filtersRef.current.city = value;
        setCityState(value);
    };
    const setCountry = (value: string) => {
        filtersRef.current.country = value;
        setCountryState(value);
    };
    const setCheckIn = (value: string) => {
        filtersRef.current.checkIn = value;
        setCheckInState(value);
    };
    const setCheckOut = (value: string) => {
        filtersRef.current.checkOut = value;
        setCheckOutState(value);
    };
    const setGuests = (value: string) => {
        filtersRef.current.guests = value;
        setGuestsState(value);
    };
    const setStarRating = (value: string) => {
        filtersRef.current.starRating = value;
        setStarRatingState(value);
    };
    const setMinimumAverageRating = (value: string) => {
        filtersRef.current.minimumAverageRating = value;
        setMinimumAverageRatingState(value);
    };
    const setSortBy = (value: string) => {
        filtersRef.current.sortBy = value;
        setSortByState(value);
    };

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
        city,
        setCity,
        country,
        setCountry,
        checkIn,
        setCheckIn,
        checkOut,
        setCheckOut,
        guests,
        setGuests,
        starRating,
        setStarRating,
        minimumAverageRating,
        setMinimumAverageRating,
        sortBy,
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
