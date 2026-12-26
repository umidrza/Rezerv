import { useEffect, useRef, useState } from "react";

import {
  cancelBooking,
  createPaymentCheckout,
} from "../../../services/bookingService";
import type { Booking, BookingDraft } from "../../../types/booking";

interface UseBookingConfirmationProps {
  hotelId: string | undefined;
  isAuthenticated: boolean;
  onLoginRequired: (draft: BookingDraft) => void;
  onAvailabilityReset: () => void;
}

export function useBookingConfirmation({
  hotelId,
  isAuthenticated,
  onLoginRequired,
  onAvailabilityReset,
}: UseBookingConfirmationProps) {
  const [confirmationBooking, setConfirmationBooking] = useState<Booking | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const confirmationTrigger = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (showConfirmation || confirmationBooking) return;
    const trigger = confirmationTrigger.current;
    if (!trigger?.isConnected) return;

    const frame = requestAnimationFrame(() => {
      if (!trigger.hasAttribute("disabled")) trigger.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [showConfirmation, confirmationBooking]);

  function openConfirmation(booking: Booking) {
    confirmationTrigger.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    setConfirmationBooking(booking);
    setShowConfirmation(true);
  }

  async function confirmBooking() {
    if (!hotelId || !confirmationBooking) return;

    if (!isAuthenticated) {
      onLoginRequired({
        hotelId,
        roomId: confirmationBooking.roomId,
        checkIn: confirmationBooking.checkIn.slice(0, 10),
        checkOut: confirmationBooking.checkOut.slice(0, 10),
        numberOfGuests: confirmationBooking.numberOfGuests,
      });
      return;
    }

    try {
      setLoading(true);
      setError("");

      const origin = window.location.origin;
      const checkout = await createPaymentCheckout(
        confirmationBooking.id,
        `${origin}/my-bookings?payment=success&bookingId=${confirmationBooking.id}`,
        `${origin}/hotels/${hotelId}?payment=cancelled&bookingId=${confirmationBooking.id}`,
      );
      setShowConfirmation(false);
      window.location.assign(checkout.checkoutUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start payment checkout.");
    } finally {
      setLoading(false);
    }
  }

  async function closeConfirmation() {
    if (!confirmationBooking) {
      setShowConfirmation(false);
      return;
    }

    try {
      setLoading(true);
      setError("");
      await cancelBooking(confirmationBooking.id);
      setConfirmationBooking(null);
      setShowConfirmation(false);
      onAvailabilityReset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to cancel the booking request.");
    } finally {
      setLoading(false);
    }
  }

  return {
    confirmationBooking,
    showConfirmation,
    loading,
    error,
    setError,
    setShowConfirmation,
    openConfirmation,
    confirmBooking,
    closeConfirmation,
  };
}
