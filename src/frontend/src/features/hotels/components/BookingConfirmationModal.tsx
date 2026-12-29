import ModalShell from "../../../shared/components/ModalShell";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import type { Booking } from "../../bookings";
import { formatCurrency } from "../../../shared/lib/formatCurrency";
import { calculateNights, formatBookingDate } from "../../bookings";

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
            <div className="w-full max-w-md rounded-xl bg-card p-5 shadow-xl sm:p-6">
                <h2
                    id="booking-confirmation-title"
                    className="text-xl font-bold text-foreground"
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
                            <div className="flex justify-between gap-4 border-t border-border pt-3">
                                <span className="font-semibold text-foreground">
                                    Total price
                                </span>
                                <span className="text-lg font-bold text-brand-accent-text">
                                    {formatCurrency(booking.totalPrice, currency)}
                                </span>
                            </div>
                            <SummaryRow label="Currency" value={currency} />
                        </>
                    ) : (
                        <p className="text-muted-foreground" role="status">
                            {loading
                                ? "Loading price information..."
                                : "Price information is unavailable. Please try again."}
                        </p>
                    )}
                </div>

                {error && <ErrorMessage message={error} className="mt-4" />}

                <p className="mt-5 text-sm text-muted-foreground">
                    This booking request is submitted and awaits hotel manager
                    approval. Completing payment does not approve it. If you
                    leave checkout unpaid, the request expires after 30 minutes.
                </p>

                <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="w-full rounded-lg border border-input px-4 py-3 text-foreground hover:bg-muted disabled:opacity-50 sm:w-auto sm:py-2"
                    >
                        {loading ? "Please wait..." : "Cancel request"}
                    </button>

                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={loading || !hasPrice}
                        className="w-full rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-4 py-3 font-semibold text-white hover:bg-brand-primary-dark disabled:opacity-50 sm:w-auto sm:py-2"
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
            <span className="text-muted-foreground">{label}</span>
            <span className="text-right font-medium">{value}</span>
        </div>
    );
}
