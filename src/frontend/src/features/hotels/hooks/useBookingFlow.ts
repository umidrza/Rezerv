import { useEffect, useRef, useState } from "react";

import {
  checkRoomAvailability,
  createBooking,
} from "../../../services/bookingService";
import type { Booking, BookingDraft } from "../../../types/booking";
import { validateBookingRequest } from "../../bookings/utils/bookingUtils";

interface UseBookingFlowProps {
  hotelId: string | undefined;
  roomCapacity?: number;
  isAuthenticated: boolean;
  onLoginRequired: (draft: BookingDraft) => void;
  restoreDraft?: boolean;
}

export function useBookingFlow({
  hotelId,
  roomCapacity,
  isAuthenticated,
  onLoginRequired,
  restoreDraft = true,
}: UseBookingFlowProps) {
  const [initialDraft] = useState<BookingDraft | null>(() => {
    if (!restoreDraft || !hotelId || !isAuthenticated) return null;
    const savedDraft = sessionStorage.getItem("bookingDraft");
    if (!savedDraft) return null;
    try {
      const draft = JSON.parse(savedDraft) as BookingDraft;
      return draft.hotelId === hotelId ? draft : null;
    } catch {
      return null;
    } finally {
      sessionStorage.removeItem("bookingDraft");
    }
  });

  const [selectedRoomId, setSelectedRoomIdState] = useState(initialDraft?.roomId ?? "");
  const [checkIn, setCheckInState] = useState(initialDraft?.checkIn ?? "");
  const [checkOut, setCheckOutState] = useState(initialDraft?.checkOut ?? "");
  const [numberOfGuests, setNumberOfGuestsState] = useState(initialDraft?.numberOfGuests ?? 1);
  const draftRestoredRef = useRef(Boolean(initialDraft));
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityConfirmed, setAvailabilityConfirmed] = useState(false);
  const [availabilityMessage, setAvailabilityMessage] = useState("");
  const [bookingLoading, setBookingLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (draftRestoredRef.current || !restoreDraft || !hotelId || !isAuthenticated) return;

    const savedDraft = sessionStorage.getItem("bookingDraft");
    if (!savedDraft) return;

    draftRestoredRef.current = true;
    sessionStorage.removeItem("bookingDraft");

    try {
      const draft = JSON.parse(savedDraft) as BookingDraft;
      if (draft.hotelId !== hotelId) return;

      queueMicrotask(() => {
        setSelectedRoomIdState(draft.roomId);
        setCheckInState(draft.checkIn);
        setCheckOutState(draft.checkOut);
        setNumberOfGuestsState(draft.numberOfGuests);
        setAvailabilityConfirmed(false);
        setAvailabilityMessage("");
        setError("");
      });
    } catch {
      // Ignore malformed drafts.
    }
  }, [hotelId, isAuthenticated, restoreDraft]);

  function resetAvailability() {
    setAvailabilityConfirmed(false);
    setAvailabilityMessage("");
    setError("");
  }

  function setSelectedRoomId(value: string) {
    setSelectedRoomIdState(value);
    resetAvailability();
  }

  function setCheckIn(value: string) {
    setCheckInState(value);
    resetAvailability();
  }

  function setCheckOut(value: string) {
    setCheckOutState(value);
    resetAvailability();
  }

  function setNumberOfGuests(value: number) {
    setNumberOfGuestsState(value);
    resetAvailability();
  }

  function validateRequest(): string | null {
    return validateBookingRequest({
      roomId: selectedRoomId,
      checkIn,
      checkOut,
      numberOfGuests,
      roomCapacity,
    });
  }

  async function handleCheckAvailability(): Promise<void> {
    const validationError = validateRequest();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    setAvailabilityLoading(true);
    setAvailabilityMessage("");

    try {
      const result = await checkRoomAvailability({
        roomId: selectedRoomId,
        checkIn,
        checkOut,
      });
      setAvailabilityConfirmed(result.isAvailable);
      setAvailabilityMessage(
        result.isAvailable
          ? "This room is available for your selected dates."
          : "This room is not available for your selected dates.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to check availability.",
      );
    } finally {
      setAvailabilityLoading(false);
    }
  }

  async function submitBooking(): Promise<Booking | null> {
    const validationError = validateRequest();
    if (validationError) {
      setError(validationError);
      return null;
    }

    if (!availabilityConfirmed) {
      setError("Please check availability before submitting.");
      return null;
    }

    if (!hotelId) return null;

    if (!isAuthenticated) {
      onLoginRequired({
        hotelId,
        roomId: selectedRoomId,
        checkIn,
        checkOut,
        numberOfGuests,
      });
      return null;
    }

    setBookingLoading(true);
    setError("");

    try {
      return await createBooking({
        hotelId,
        roomId: selectedRoomId,
        checkIn,
        checkOut,
        numberOfGuests,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to submit booking.",
      );
      return null;
    } finally {
      setBookingLoading(false);
    }
  }

  return {
    selectedRoomId,
    setSelectedRoomId,
    checkIn,
    setCheckIn,
    checkOut,
    setCheckOut,
    numberOfGuests,
    setNumberOfGuests,
    availabilityLoading,
    availabilityConfirmed,
    availabilityMessage,
    bookingLoading,
    setBookingLoading,
    error,
    setError,
    resetAvailability,
    handleCheckAvailability,
    submitBooking,
  };
}
