
import { useState } from "react";
import { useParams } from "react-router";

import { useHotelBookings } from "../hooks/useHotelBookings";
import { useBookingActions } from "../hooks/useBookingActions";

import BookingPageHeader from "../components/BookingPageHeader";
import BookingList from "../components/BookingList";
import BookingSection from "../components/BookingSection";
import BookingStatusBadge from "../components/BookingStatusBadge";
import BookingDates from "../components/BookingDates";
import BookingGuestInfo from "../components/BookingGuestInfo";
import BookingPriceSummary from "../components/BookingPriceSummary";
import BookingActions from "../components/BookingActions";
import LoadingState from "../../../components/LoadingState";
import ErrorMessage from "../../../components/ErrorMessage";
import SuccessMessage from "../../../components/SuccessMessage";
import ConfirmDialog from "../../../components/ConfirmDialog";
import { getStatusLabel } from "../utils/bookingUtils";

export default function HotelBookingsPage() {
    const [successMessage, setSuccessMessage] = useState("");
    const [rejectBookingId, setRejectBookingId] = useState<string | null>(null);
    const { hotelId } = useParams<{ hotelId: string }>();
    const {
        bookings,
        setBookings,
        loading,
        error: loadingError,
    } = useHotelBookings(hotelId);

    const {
        processingBookingId,
        processingAction,
        error: actionError,
        executeAction,
    } = useBookingActions();

    async function handleAction(
        bookingId: string,
        action: "approve" | "reject"
    ) {
        if (processingBookingId !== null) return;

        if (action === "reject") {
            setRejectBookingId(bookingId);
            return;
        }

        await executeBookingAction(bookingId, action);
    }

    async function executeBookingAction(
        bookingId: string,
        action: "approve" | "reject"
    ) {
        setSuccessMessage("");
        const success = await executeAction(bookingId, action);

        if (success) {
            setBookings((current) =>
                current.map((booking) =>
                    booking.id === bookingId
                        ? {
                            ...booking,
                            status: action === "approve"
                                ? "Approved"
                                : "Rejected",
                        }
                        : booking
                )
            );
            setSuccessMessage(action === "approve"
                ? "Booking accepted successfully."
                : "Booking rejected successfully.");
        }
    }

    async function confirmRejection() {
        if (!rejectBookingId) return;
        const bookingId = rejectBookingId;
        setRejectBookingId(null);
        await executeBookingAction(bookingId, "reject");
    }

    if (loading) {
        return <LoadingState message="Loading hotel bookings..." />;
    }

    return (
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
            <BookingPageHeader
                title="Hotel Bookings"
                description="Review and manage booking requests for this hotel."
            />

            <div className="mb-6">
                <ErrorMessage message={loadingError || actionError} />
            </div>

            <div className="mb-3">
                <SuccessMessage message={successMessage} />
            </div>

            {bookings.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                    <p className="font-semibold text-slate-800">No booking requests yet</p>
                    <p className="mt-1 text-sm text-slate-500">New reservations for this property will appear here.</p>
                </div>
            ) : (
                <BookingList>
                    {bookings.map((booking) => (
                        <BookingSection
                            key={booking.id}
                            title={booking.hotelName}
                        >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className="text-sm text-slate-500">
                                    Room {booking.roomNumber} · {booking.roomTypeName}
                                </p>

                                <BookingStatusBadge status={booking.status} />
                            </div>

                            <div className="mt-5">
                                <BookingDates
                                    checkIn={booking.checkIn}
                                    checkOut={booking.checkOut}
                                />
                            </div>

                            <div className="mt-5">
                                <BookingGuestInfo
                                    numberOfGuests={booking.numberOfGuests}
                                />
                            </div>

                            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                                <BookingPriceSummary
                                    totalPrice={booking.totalPrice}
                                />

                                {getStatusLabel(booking.status) === "Submitted" && (
                                    <BookingActions
                                        onApprove={() => handleAction(booking.id, "approve")}
                                        onReject={() => handleAction(booking.id, "reject")}
                                        showApproveReject
                                        approveLabel="Accept"
                                        disabled={processingBookingId !== null}
                                        loading={processingBookingId === booking.id}
                                        loadingAction={
                                            processingBookingId === booking.id
                                                ? processingAction ?? undefined
                                                : undefined
                                        }
                                    />
                                )}
                            </div>
                        </BookingSection>
                    ))}
                </BookingList>
            )}
            <ConfirmDialog
                open={rejectBookingId !== null}
                title="Reject this booking?"
                description="The customer will be notified that this booking request was rejected."
                confirmLabel="Reject booking"
                tone="danger"
                onCancel={() => setRejectBookingId(null)}
                onConfirm={() => void confirmRejection()}
            />
        </div>
    );
}
