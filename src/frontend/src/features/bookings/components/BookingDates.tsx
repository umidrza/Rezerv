
import {
  calculateNights,
  formatBookingDate,
} from "../utils/bookingUtils";

interface BookingDatesProps {
  checkIn: string;
  checkOut: string;
}

export default function BookingDates({
  checkIn,
  checkOut,
}: BookingDatesProps) {
  const nights = calculateNights(checkIn, checkOut);

  return (
    <div
      role="group"
      aria-label={`${nights} ${nights === 1 ? "night" : "nights"} stay`}
      className="grid gap-4 sm:grid-cols-2"
    >
      <div>
        <p className="text-sm text-muted-foreground">Check-in</p>
        <p className="font-medium">{formatBookingDate(checkIn)}</p>
      </div>

      <div>
        <p className="text-sm text-muted-foreground">Check-out</p>
        <p className="font-medium">{formatBookingDate(checkOut)}</p>
      </div>
    </div>
  );
}
