import { useCallback, useEffect, useState } from "react";
import type { Booking } from "../../../types/booking";

interface UseBookingsProps {
  fetchBookings: () => Promise<Booking[]>;
  fallbackError: string;
}

export function useBookings({
  fetchBookings,
  fallbackError,
}: UseBookingsProps) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await fetchBookings();
      setBookings(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : fallbackError);
    } finally {
      setLoading(false);
    }
  }, [fetchBookings, fallbackError]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  return {
    bookings,
    setBookings,
    loading,
    error,
    loadBookings,
  };
}
