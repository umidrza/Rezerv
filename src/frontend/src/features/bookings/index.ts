export { default as BookingStatusBadge } from "./components/BookingStatusBadge";
export { default as BookingPageHeader } from "./components/BookingPageHeader";
export { useBookingConfirmation } from "./hooks/useBookingConfirmation";
export { useBookingFlow } from "./hooks/useBookingFlow";
export {
  approveBooking,
  cancelBooking,
  checkRoomAvailability,
  createBooking,
  createPaymentCheckout,
  getBookingById,
  getHotelBookings,
  getMyBookings,
  rejectBooking,
} from "./api/bookingService";
export type { PaymentCheckout } from "./api/bookingService";
export type {
  Booking,
  BookingDraft,
  BookingStatus,
  BookingStatusName,
  CheckRoomAvailabilityRequest,
  CheckRoomAvailabilityResponse,
  CreateBookingRequest,
} from "./types/booking";
export {
  calculateNights,
  formatBookingDate,
  getStatusLabel,
  getStatusStyle,
  isSubmittedStatus,
  canCancelBooking,
  toInputDate,
  getDateError,
  validateBookingRequest,
} from "./utils/bookingUtils";
