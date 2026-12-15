import { useEffect, useRef, useState } from "react";
import {
    checkRoomAvailability,
    cancelBooking,
    createBooking,
    createPaymentCheckout,
} from "../../../services/bookingService";
import type { Hotel } from "../../../types/hotel";
import type {
    Booking,
    BookingDraft,
} from "../../../types/booking";

interface UseHotelBookingProps {
    hotel: Hotel | null;
    isAuthenticated: boolean;
    onLoginRequired: (draft: BookingDraft) => void;
}

export function getDateError(
    checkIn: string,
    checkOut: string,
): string | null {
    if (!checkIn || !checkOut || checkOut <= checkIn) {
        return "Please select valid check-in and check-out dates.";
    }

    return null;
}

export function useHotelBooking({
    hotel,
    isAuthenticated,
    onLoginRequired,
}: UseHotelBookingProps) {
    const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
    const [checkIn, setCheckIn] = useState("");
    const [checkOut, setCheckOut] = useState("");
    const [numberOfGuests, setNumberOfGuests] = useState(1);

    const [availabilityLoading, setAvailabilityLoading] = useState(false);
    const [availabilityConfirmed, setAvailabilityConfirmed] = useState(false);
    const [availabilityMessage, setAvailabilityMessage] = useState("");

    const [bookingLoading, setBookingLoading] = useState(false);
    const [confirmationBooking, setConfirmationBooking] = useState<Booking | null>(null);
    const confirmationTrigger = useRef<HTMLElement | null>(null);
    const [error, setError] = useState("");
    const [showConfirmation, setShowConfirmation] = useState(false);

    // Restore booking draft after login
    useEffect(() => {
        if (!hotel || !isAuthenticated) return;

        const savedDraft = sessionStorage.getItem("bookingDraft");
        if (!savedDraft) return;

        try {
            const draft = JSON.parse(savedDraft) as BookingDraft;

            if (draft.hotelId === hotel.id) {
                setSelectedRoomId(draft.roomId);
                setCheckIn(draft.checkIn);
                setCheckOut(draft.checkOut);
                setNumberOfGuests(draft.numberOfGuests);
            }
        } catch {
            console.error("Invalid booking draft.");
        } finally {
            sessionStorage.removeItem("bookingDraft");
        }
    }, [hotel, isAuthenticated]);

    // Reset availability when booking details change
    useEffect(() => {
        setAvailabilityConfirmed(false);
        setAvailabilityMessage("");
    }, [selectedRoomId, checkIn, checkOut, numberOfGuests]);

    useEffect(() => {
        if (showConfirmation || confirmationBooking) return;
        const trigger = confirmationTrigger.current;
        if (!trigger?.isConnected) return;

        const frame = requestAnimationFrame(() => {
            if (!trigger.hasAttribute("disabled")) trigger.focus();
        });
        return () => cancelAnimationFrame(frame);
    }, [showConfirmation, confirmationBooking]);

    function validateDates(): boolean {
        const dateError = getDateError(checkIn, checkOut);
        if (dateError) {
            setError(dateError);
            return false;
        }

        return true;
    }

    async function handleCheckAvailability() {
        if (!selectedRoomId) {
            setError("Please select a room.");
            return;
        }

        if (!validateDates()) {
            return;
        }

        try {
            setError("");
            setAvailabilityMessage("");
            setAvailabilityLoading(true);

            const result = await checkRoomAvailability({
                roomId: selectedRoomId,
                checkIn,
                checkOut,
            });

            setAvailabilityConfirmed(result.isAvailable);
            setAvailabilityMessage(
                result.isAvailable
                    ? "This room is available for your selected dates."
                    : "This room is not available for your selected dates."
            );
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to check availability."
            );
        } finally {
            setAvailabilityLoading(false);
        }
    }

    async function handleBookingClick() {
        setError("");

        if (!selectedRoomId) {
            setError("Please select a room.");
            return;
        }

        if (!validateDates()) {
            return;
        }

        if (numberOfGuests < 1) {
            setError("Please select at least one guest.");
            return;
        }

        if (!availabilityConfirmed) {
            setError("Please check room availability first.");
            return;
        }

        if (!hotel || !selectedRoomId) return;

        if (!isAuthenticated) {
            onLoginRequired({
                hotelId: hotel.id,
                roomId: selectedRoomId,
                checkIn,
                checkOut,
                numberOfGuests,
            });
            return;
        }

        if (confirmationBooking) {
            setShowConfirmation(true);
            return;
        }

        confirmationTrigger.current = document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
        try {
            setBookingLoading(true);
            const booking = await createBooking({
                hotelId: hotel.id,
                roomId: selectedRoomId,
                checkIn,
                checkOut,
                numberOfGuests,
            });
            setConfirmationBooking(booking);
            setShowConfirmation(true);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to submit booking."
            );
        } finally {
            setBookingLoading(false);
        }
    }

    async function handleConfirmBooking() {
        if (!hotel || !confirmationBooking) return;

        if (!isAuthenticated) {
            onLoginRequired({
                hotelId: hotel.id,
                roomId: confirmationBooking.roomId,
                checkIn: confirmationBooking.checkIn.slice(0, 10),
                checkOut: confirmationBooking.checkOut.slice(0, 10),
                numberOfGuests: confirmationBooking.numberOfGuests,
            });
            return;
        }

        try {
            setBookingLoading(true);
            setError("");

            const origin = window.location.origin;
            const checkout = await createPaymentCheckout(
                confirmationBooking.id,
                `${origin}/my-bookings?payment=success&bookingId=${confirmationBooking.id}`,
                `${origin}/hotels/${hotel.id}?payment=cancelled&bookingId=${confirmationBooking.id}`,
            );
            setShowConfirmation(false);
            window.location.assign(checkout.checkoutUrl);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to start payment checkout."
            );
        } finally {
            setBookingLoading(false);
        }
    }

    async function handleCloseConfirmation() {
        if (!confirmationBooking) {
            setShowConfirmation(false);
            return;
        }

        try {
            setBookingLoading(true);
            setError("");
            await cancelBooking(confirmationBooking.id);
            setConfirmationBooking(null);
            setShowConfirmation(false);
            setAvailabilityConfirmed(false);
            setAvailabilityMessage("");
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Failed to cancel the booking request."
            );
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
        confirmationBooking,
        error,
        showConfirmation,
        setShowConfirmation,
        handleCheckAvailability,
        handleBookingClick,
        handleConfirmBooking,
        handleCloseConfirmation,
    };
}
