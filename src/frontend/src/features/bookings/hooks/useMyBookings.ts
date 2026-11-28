import { getMyBookings } from "../../../services/bookingService";
import { useBookings } from "./useBookings";

export function useMyBookings() {
  return useBookings({
    fetchBookings: getMyBookings,
    fallbackError: "Failed to load your bookings.",
  });
}
