
import { useMyBookings } from "../hooks/useMyBookings";
import { useBookingActions } from "../hooks/useBookingActions";

import BookingPageHeader from "../components/BookingPageHeader";
import BookingList from "../components/BookingList";
import BookingCard from "../components/BookingCard";
import EmptyState from "../../../shared/components/EmptyState";
import LoadingState from "../../../shared/components/LoadingState";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import SuccessMessage from "../../../shared/components/SuccessMessage";
import ConfirmDialog from "../../../shared/components/ConfirmDialog";
import { useSearchParams } from "react-router";
import { useState } from "react";

export default function MyBookingsPage() {
  const [searchParams] = useSearchParams();
  const [cancelBookingId, setCancelBookingId] = useState<string | null>(null);
  const {
    bookings,
    setBookings,
    loading,
    error: loadingError,
  } = useMyBookings();

  const {
    processingBookingId,
    error: actionError,
    executeAction,
  } = useBookingActions();

  async function handleCancelBooking(bookingId: string) {
    if (processingBookingId !== null) return;
    setCancelBookingId(bookingId);
  }

  async function confirmCancellation() {
    if (!cancelBookingId) return;
    const bookingId = cancelBookingId;
    setCancelBookingId(null);
    const success = await executeAction(bookingId, "cancel");

    if (success) {
      setBookings((current) =>
        current.map((booking) =>
          booking.id === bookingId
            ? { ...booking, status: "Cancelled" }
            : booking
        )
      );
    }
  }

  if (loading) {
    return <LoadingState message="Loading your bookings..." />;
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <BookingPageHeader
        title="My Bookings"
        description="View and manage your hotel reservations."
      />

      <div className="mb-6">
        <ErrorMessage message={loadingError || actionError} />
      </div>

      {searchParams.get("payment") === "success" && (
        <SuccessMessage
          message="Checkout completed. Your booking request remains submitted and awaits hotel manager approval."
          className="mb-6 rounded-lg bg-green-100 p-4 text-green-700"
        />
      )}

      {bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          message="Your bookings will appear here after you submit a booking request."
          className="rounded-xl border border-slate-200 bg-white p-8 text-center"
          messageClassName="mt-2 text-slate-500"
        />
      ) : (
        <BookingList>
          {bookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onCancel={handleCancelBooking}
              isCancelling={processingBookingId === booking.id}
              disabled={processingBookingId !== null}
            />
          ))}
        </BookingList>
      )}
      <ConfirmDialog
        open={cancelBookingId !== null}
        title="Cancel this booking?"
        description="The booking will be cancelled and any eligible payment refund may be processed."
        confirmLabel="Cancel booking"
        tone="danger"
        onCancel={() => setCancelBookingId(null)}
        onConfirm={() => void confirmCancellation()}
      />
    </div>
  );
}
