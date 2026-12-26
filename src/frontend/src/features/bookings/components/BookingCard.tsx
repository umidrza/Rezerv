
import { Link } from "react-router";

import type { Booking } from "../types/booking";
import { bookingDetailsPath } from "../../../shared/routing/routes";
import { hotelDetailsPath } from "../../../shared/routing/routes";

import BookingStatusBadge from "./BookingStatusBadge";
import BookingActions from "./BookingActions";
import { formatCurrency } from "../../../shared/lib/formatCurrency";

import {
    canCancelBooking,
} from "../utils/bookingUtils";
import { calculateNights, formatBookingDate } from "../utils/bookingUtils";
import { MapPin } from "lucide-react";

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
    const imageOptions = [
        "/images/hotel-exterior.png",
        "/images/hotel-pool.png",
        "/images/explore-casa.png",
        "/images/hotel-ocean-suite.png",
    ];
    const imageIndex = Array.from(booking.hotelId).reduce(
        (hash, character) => (hash + character.charCodeAt(0)) % imageOptions.length,
        0,
    );

    return (
        <article className="grid overflow-hidden rounded-[12px] border border-[#e4e4e7] bg-white md:grid-cols-[240px_minmax(0,1fr)]">
            <div className="relative min-h-[190px] md:min-h-[210px]">
                <img src={imageOptions[imageIndex]} alt={booking.hotelName} className="absolute inset-0 h-full w-full object-cover" />
            </div>
            <div className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <BookingStatusBadge status={booking.status} variant="dashboard" />
                            <span className="text-[9px] text-[#71717a]">RZ-{booking.id.slice(-6).toUpperCase()}</span>
                        </div>
                        <h2 className="mt-2 text-[18px] font-bold leading-6 text-[#18181b]">{booking.hotelName}</h2>
                        <p className="mt-1 flex items-center gap-1 text-[10px] text-[#71717a]">
                            <MapPin size={11} /> {booking.roomTypeName} · Room {booking.roomNumber}
                        </p>
                    </div>
                    <div className="text-right">
                        <p className="text-[16px] font-bold text-[#18181b]">{formatCurrency(booking.totalPrice)}</p>
                        <p className="mt-1 text-[9px] text-[#71717a]">{booking.paymentStatus === "Paid" ? "Paid" : "Pay at property"}</p>
                    </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#f4f4f5] pt-4 sm:grid-cols-4">
                    <CardDetail label="Check-in" value={formatBookingDate(booking.checkIn)} />
                    <CardDetail label="Check-out" value={formatBookingDate(booking.checkOut)} />
                    <CardDetail label="Stay" value={`${calculateNights(booking.checkIn, booking.checkOut)} Nights · ${booking.numberOfGuests} Adults`} />
                    <CardDetail label="Booked on" value={formatBookingDate(booking.createdAt)} />
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                    <Link
                        to={bookingDetailsPath(booking.id)}
                        aria-label="View details →"
                        className="rounded-[8px] bg-[#c84b09] px-3 py-2 text-[10px] font-bold text-white hover:bg-[#9f3b07]"
                    >
                        View Details
                    </Link>
                    {canCancelBooking(booking.status) ? (
                        <BookingActions
                            onCancel={() => onCancel(booking.id)}
                            showCancel
                            disabled={disabled}
                            loading={isCancelling}
                        />
                    ) : (
                        <Link to={hotelDetailsPath(booking.hotelId)} className="rounded-[8px] border border-[#e4e4e7] px-3 py-2 text-[10px] font-bold text-[#18181b] hover:bg-[#fafafa]">
                            View Hotel
                        </Link>
                    )}
                </div>
            </div>
        </article>
    );
}

function CardDetail({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <p className="text-[9px] text-[#71717a]">{label}</p>
            <p className="mt-1 text-[10px] font-bold text-[#18181b]">{value}</p>
        </div>
    );
}
