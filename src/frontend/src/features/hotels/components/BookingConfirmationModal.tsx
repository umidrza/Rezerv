import ModalShell from "../../../components/ModalShell";
import ErrorMessage from "../../../components/ErrorMessage";
import type { Booking } from "../../../types/booking";
import { formatCurrency } from "../../../utils/formatCurrency";
import {
    calculateNights,
    formatBookingDate,
} from "../../bookings/utils/bookingUtils";

interface BookingConfirmationModalProps {
    isOpen: boolean;
    hotelName: string;
    booking: Booking | null;
    currency: string;
    loading: boolean;
    error: string;
    onClose: () => void;
    onConfirm: () => void;
}

export default function BookingConfirmationModal({
    isOpen,
    hotelName,
    booking,
    currency,
    loading,
    error,
    onClose,
    onConfirm,
}: BookingConfirmationModalProps) {
    if (!isOpen) return null;

    const hasPrice = booking !== null &&
        Number.isFinite(booking.pricePerNight) &&
        Number.isFinite(booking.totalPrice);
    const nights = booking
        ? calculateNights(booking.checkIn, booking.checkOut)
        : 0;

    return (
        <ModalShell
            aria-labelledby="booking-confirmation-title"
            onEscapeKeyDown={onClose}
        >
            <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl sm:p-6">
                <h2
                    id="booking-confirmation-title"
                    className="text-xl font-bold text-slate-900"
                >
                    Review your booking
                </h2>

                <div className="mt-5 space-y-3 text-sm">
                    <SummaryRow label="Hotel" value={hotelName} />
                    <SummaryRow
                        label="Room"
                        value={booking
                            ? `${booking.roomTypeName} · Room ${booking.roomNumber}`
                            : "Loading room details..."}
                    />
                    <SummaryRow
                        label="Check-in"
                        value={booking ? formatBookingDate(booking.checkIn) : "—"}
                    />
                    <SummaryRow
                        label="Check-out"
                        value={booking ? formatBookingDate(booking.checkOut) : "—"}
                    />
                    <SummaryRow
                        label="Nights"
                        value={booking ? String(nights) : "—"}
                    />
                    <SummaryRow
                        label="Guests"
                        value={booking ? String(booking.numberOfGuests) : "—"}
                    />

                    {hasPrice ? (
                        <>
                            <SummaryRow
                                label="Price per night"
                                value={formatCurrency(booking.pricePerNight, currency)}
                            />
                            <div className="flex justify-between gap-4 border-t border-slate-100 pt-3">
                                <span className="font-semibold text-slate-900">
                                    Total price
                                </span>
                                <span className="text-lg font-bold text-orange-700">
                                    {formatCurrency(booking.totalPrice, currency)}
                                </span>
                            </div>
                            <SummaryRow label="Currency" value={currency} />
                        </>
                    ) : (
                        <p className="text-slate-500" role="status">
                            {loading
                                ? "Loading price information..."
                                : "Price information is unavailable. Please try again."}
                        </p>
                    )}
                </div>

                {error && <ErrorMessage message={error} className="mt-4" />}

                <p className="mt-5 text-sm text-slate-500">
                    This booking request is submitted and awaits hotel manager
                    approval. Completing payment does not approve it. If you
                    leave checkout unpaid, the request expires after 30 minutes.
                </p>

                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-700 hover:bg-slate-50 disabled:opacity-50 sm:w-auto sm:py-2"
                    >
                        {loading ? "Please wait..." : "Cancel request"}
                    </button>

                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={loading || !hasPrice}
                        className="w-full rounded-lg bg-orange-700 px-4 py-3 font-semibold text-white hover:bg-orange-800 disabled:opacity-50 sm:w-auto sm:py-2"
                    >
                        {loading ? "Please wait..." : "Continue to payment"}
                    </button>
                </div>
            </div>
        </ModalShell>
    );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex justify-between gap-4">
            <span className="text-slate-500">{label}</span>
            <span className="text-right font-medium">{value}</span>
        </div>
    );
}
