import { useEffect, useRef, useState } from "react";

import {
  cancelBooking,
} from "../api/bookingService";
import type { Booking, BookingDraft } from "../types/booking";
import { bookingCheckoutPath } from "../../../shared/routing/routes";
import { getErrorMessage } from "../../../shared/lib/getErrorMessage";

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

    setShowConfirmation(false);
    const checkoutPath = bookingCheckoutPath(confirmationBooking.id);
    window.history.pushState({}, "", checkoutPath);
    window.dispatchEvent(new PopStateEvent("popstate"));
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
      setError(
        getErrorMessage(err, "Failed to cancel the booking request."),
      );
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
