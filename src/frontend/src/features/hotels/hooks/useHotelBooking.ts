import type { Hotel } from "../../../types/hotel";
import type { BookingDraft } from "../../../types/booking";
import { getDateError } from "../../bookings/utils/bookingUtils";
import { useBookingFlow } from "./useBookingFlow";
import { useBookingConfirmation } from "./useBookingConfirmation";

interface UseHotelBookingProps {
  hotel: Hotel | null;
  isAuthenticated: boolean;
  onLoginRequired: (draft: BookingDraft) => void;
}

export { getDateError };

export function useHotelBooking({
  hotel,
  isAuthenticated,
  onLoginRequired,
}: UseHotelBookingProps) {
  const flow = useBookingFlow({
    hotelId: hotel?.id,
    isAuthenticated,
    onLoginRequired,
  });

  const confirmation = useBookingConfirmation({
    hotelId: hotel?.id,
    isAuthenticated,
    onLoginRequired,
    onAvailabilityReset: flow.resetAvailability,
  });

  async function handleBookingClick() {
    if (confirmation.confirmationBooking) {
      confirmation.openConfirmation(confirmation.confirmationBooking);
      return;
    }

    const booking = await flow.submitBooking();
    if (booking) {
      confirmation.openConfirmation(booking);
    }
  }

  return {
    selectedRoomId: flow.selectedRoomId,
    setSelectedRoomId: flow.setSelectedRoomId,
    checkIn: flow.checkIn,
    setCheckIn: flow.setCheckIn,
    checkOut: flow.checkOut,
    setCheckOut: flow.setCheckOut,
    numberOfGuests: flow.numberOfGuests,
    setNumberOfGuests: flow.setNumberOfGuests,
    availabilityLoading: flow.availabilityLoading,
    availabilityConfirmed: flow.availabilityConfirmed,
    availabilityMessage: flow.availabilityMessage,
    bookingLoading: flow.bookingLoading || confirmation.loading,
    confirmationBooking: confirmation.confirmationBooking,
    error: confirmation.error || flow.error,
    showConfirmation: confirmation.showConfirmation,
    setShowConfirmation: confirmation.setShowConfirmation,
    handleCheckAvailability: flow.handleCheckAvailability,
    handleBookingClick,
    handleConfirmBooking: confirmation.confirmBooking,
    handleCloseConfirmation: confirmation.closeConfirmation,
  };
}
