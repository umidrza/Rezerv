import { useCallback } from "react";

import { getHotelBookings } from "../../../services/bookingService";
import { useBookings } from "./useBookings";

export function useHotelBookings(hotelId: string | undefined) {
  const fetchBookings = useCallback(() => {
    if (!hotelId) {
      throw new Error("Unable to load hotel bookings.");
    }

    return getHotelBookings(hotelId);
  }, [hotelId]);

  return useBookings({
    fetchBookings,
    fallbackError: "Failed to load hotel bookings.",
  });
}
