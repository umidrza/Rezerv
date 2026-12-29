
interface BookingGuestInfoProps {
  numberOfGuests: number;
}

export default function BookingGuestInfo({
  numberOfGuests,
}: BookingGuestInfoProps) {
  return (
    <div>
      <p className="text-sm text-muted-foreground">Guests</p>
      <p className="font-medium">{numberOfGuests}</p>
    </div>
  );
}
