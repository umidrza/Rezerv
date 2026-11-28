import { useCallback } from "react";
import { getBookingById } from "../../../services/bookingService";
import type { Booking } from "../../../types/booking";
import { useAsyncData } from "../../../hooks/useAsyncData";

export function useBookingDetails(id: string | undefined) {
    const fetchBooking = useCallback(() => {
        if (!id) {
            return Promise.reject(new Error("Booking ID is missing."));
        }

        return getBookingById(id);
    }, [id]);

    const { data: booking, loading, error } = useAsyncData({
        fetchData: fetchBooking,
        dependencies: [fetchBooking],
        fallbackError: "Failed to load booking.",
        initialData: null as Booking | null,
    });

    return { booking, loading, error };
}