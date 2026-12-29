import { useEffect, useRef, useState } from "react";

import {
  checkRoomAvailability,
  createBooking,
} from "../api/bookingService";
import type { Booking, BookingDraft } from "../types/booking";
import {
  parseBookingDraft,
  validateBookingRequest,
} from "../utils/bookingUtils";

interface UseBookingFlowProps {
  hotelId: string | undefined;
  roomCapacity?: number;
  isAuthenticated: boolean;
  onLoginRequired: (draft: BookingDraft) => void;
  restoreDraft?: boolean;
}

interface BookingDraftReadResult {
  draft: BookingDraft | null;
  invalid: boolean;
}

export function useBookingFlow({
  hotelId,
  roomCapacity,
  isAuthenticated,
  onLoginRequired,
  restoreDraft = true,
}: UseBookingFlowProps) {
  const [initialDraftResult] = useState<BookingDraftReadResult>(() => {
    if (!restoreDraft || !hotelId || !isAuthenticated) {
      return { draft: null, invalid: false };
    }
    return consumeBookingDraft(hotelId);
  });
  const initialDraft = initialDraftResult.draft;

  const [selectedRoomId, setSelectedRoomIdState] = useState(initialDraft?.roomId ?? "");
  const [checkIn, setCheckInState] = useState(initialDraft?.checkIn ?? "");
  const [checkOut, setCheckOutState] = useState(initialDraft?.checkOut ?? "");
  const [numberOfGuests, setNumberOfGuestsState] = useState(initialDraft?.numberOfGuests ?? 1);
  const draftRestoredRef = useRef(Boolean(initialDraft));
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityConfirmed, setAvailabilityConfirmed] = useState(false);
  const [availabilityMessage, setAvailabilityMessage] = useState("");
  const [bookingLoading, setBookingLoading] = useState(false);
  const [error, setError] = useState(
    initialDraftResult.invalid
      ? "Saved booking details could not be restored. Please enter them again."
      : "",
  );

  useEffect(() => {
    if (draftRestoredRef.current || !restoreDraft || !hotelId || !isAuthenticated) return;

    if (sessionStorage.getItem("bookingDraft") === null) return;
    draftRestoredRef.current = true;

    const { draft, invalid } = consumeBookingDraft(hotelId);
    if (!draft && !invalid) return;

    let isCurrent = true;
    queueMicrotask(() => {
      if (!isCurrent) return;
      if (!draft) {
        setError("Saved booking details could not be restored. Please enter them again.");
        return;
      }

      setSelectedRoomIdState(draft.roomId);
      setCheckInState(draft.checkIn);
      setCheckOutState(draft.checkOut);
      setNumberOfGuestsState(draft.numberOfGuests);
      setAvailabilityConfirmed(false);
      setAvailabilityMessage("");
      setError("");
    });

    return () => {
      isCurrent = false;
    };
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

function consumeBookingDraft(hotelId: string): BookingDraftReadResult {
  const savedDraft = sessionStorage.getItem("bookingDraft");
  if (savedDraft === null) return { draft: null, invalid: false };

  sessionStorage.removeItem("bookingDraft");
  const draft = parseBookingDraft(savedDraft, hotelId);
  return { draft, invalid: draft === null };
}
