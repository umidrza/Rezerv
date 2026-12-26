import { formatBookingDate } from "../utils/bookingUtils";

interface BookingStaySummaryProps {
  checkIn: string;
  checkOut: string;
  numberOfGuests: number;
}

export default function BookingStaySummary({
  checkIn,
  checkOut,
  numberOfGuests,
}: BookingStaySummaryProps) {
  return (
    <div className="mt-5 grid gap-4 rounded-lg bg-slate-50 p-4 sm:grid-cols-3">
      <div>
        <p className="text-sm text-slate-500">Check-in</p>
        <p className="font-medium">{formatBookingDate(checkIn)}</p>
      </div>
      <div>
        <p className="text-sm text-slate-500">Check-out</p>
        <p className="font-medium">{formatBookingDate(checkOut)}</p>
      </div>
      <div>
        <p className="text-sm text-slate-500">Guests</p>
        <p className="font-medium">{numberOfGuests}</p>
      </div>
    </div>
  );
}
