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
    <div className="mt-5 grid gap-4 rounded-lg bg-muted p-4 sm:grid-cols-3">
      <div>
        <p className="text-sm text-muted-foreground">Check-in</p>
        <p className="font-medium">{formatBookingDate(checkIn)}</p>
      </div>
      <div>
        <p className="text-sm text-muted-foreground">Check-out</p>
        <p className="font-medium">{formatBookingDate(checkOut)}</p>
      </div>
      <div>
        <p className="text-sm text-muted-foreground">Guests</p>
        <p className="font-medium">{numberOfGuests}</p>
      </div>
    </div>
  );
}
