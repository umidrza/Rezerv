
import { Link } from "react-router";

import type { Booking } from "../types/booking";
import { bookingDetailsPath } from "../../../shared/routing/routes";

import BookingStatusBadge from "./BookingStatusBadge";
import BookingActions from "./BookingActions";
import { formatCurrency } from "../../../shared/lib/formatCurrency";

import {
    canCancelBooking,
} from "../utils/bookingUtils";
import BookingStaySummary from "./BookingStaySummary";

interface BookingCardProps {
    booking: Booking;
    onCancel: (bookingId: string) => void;
    isCancelling: boolean;
    disabled: boolean;
}

export default function BookingCard({
    booking,
    onCancel,
    isCancelling,
    disabled,
}: BookingCardProps) {
    return (
        <div className="rounded-[16px] border border-[#e4e4e7] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.05)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p className="text-sm text-slate-500">Hotel</p>
                    <p className="font-medium text-slate-800">
                        {booking.hotelName}
                    </p>
                </div>

                <BookingStatusBadge status={booking.status} />
            </div>

            <BookingStaySummary
                checkIn={booking.checkIn}
                checkOut={booking.checkOut}
                numberOfGuests={booking.numberOfGuests}
            />

            <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="text-sm text-slate-500">Total price</p>
                <p className="text-xl font-bold text-orange-700">
                    {formatCurrency(booking.totalPrice)}
                </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                <Link
                    to={bookingDetailsPath(booking.id)}
                    className="font-medium text-orange-700 hover:text-orange-700"
                >
                    View details →
                </Link>

                {canCancelBooking(booking.status) && (
                    <>
                        {booking.paymentStatus === "Paid" && (
                            <p className="text-xs text-slate-500">
                                Cancellation before check-in includes a refund.
                            </p>
                        )}
                        <BookingActions
                            onCancel={() => onCancel(booking.id)}
                            showCancel
                            disabled={disabled}
                            loading={isCancelling}
                        />
                    </>
                )}
            </div>
        </div>
    );
}
