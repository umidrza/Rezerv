import type { Booking } from "../types/booking";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";

interface UseBookingsProps {
  fetchBookings: () => Promise<Booking[]>;
  fallbackError: string;
}

export function useBookings({
  fetchBookings,
  fallbackError,
}: UseBookingsProps) {
  const {
    data: bookings,
    setData: setBookings,
    loading,
    error,
    load: loadBookings,
  } = useAsyncData({
    fetchData: fetchBookings,
    fallbackError,
    initialData: [] as Booking[],
  });

  return {
    bookings,
    setBookings,
    loading,
    error,
    loadBookings,
  };
}
