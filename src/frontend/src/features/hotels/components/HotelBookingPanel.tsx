import ErrorMessage from "../../../shared/components/ErrorMessage";
import { formatCurrency } from "../../../shared/lib/formatCurrency";

interface HotelBookingPanelProps {
  lowestPrice: number;
  nights: number;
  checkIn: string;
  checkOut: string;
  numberOfGuests: number;
  availabilityLoading: boolean;
  availabilityConfirmed: boolean;
  availabilityMessage: string;
  bookingLoading: boolean;
  error: string;
  onCheckInChange: (value: string) => void;
  onCheckOutChange: (value: string) => void;
  onGuestsChange: (value: number) => void;
  onCheckAvailability: () => void;
  onBooking: () => void;
}

export default function HotelBookingPanel({
  lowestPrice,
  nights,
  checkIn,
  checkOut,
  numberOfGuests,
  availabilityLoading,
  availabilityConfirmed,
  availabilityMessage,
  bookingLoading,
  error,
  onCheckInChange,
  onCheckOutChange,
  onGuestsChange,
  onCheckAvailability,
  onBooking,
}: HotelBookingPanelProps) {
  return (
    <aside className="h-fit rounded-[16px] border border-border bg-card p-6 lg:col-span-4 lg:sticky lg:top-24">
      <p className="text-[18px] font-semibold text-foreground">
        {formatCurrency(lowestPrice)} <span className="text-[12px] text-muted-foreground">/ night</span>
      </p>
      <p className="mt-1 text-[12px] font-semibold text-muted-foreground">Available</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="text-[12px] font-semibold text-muted-foreground">
          Check-in
          <input type="date" value={checkIn} onChange={(event) => onCheckInChange(event.target.value)} className="field-control mt-1 h-10 text-[13px]" />
        </label>
        <label className="text-[12px] font-semibold text-muted-foreground">
          Check-out
          <input type="date" value={checkOut} onChange={(event) => onCheckOutChange(event.target.value)} className="field-control mt-1 h-10 text-[13px]" />
        </label>
      </div>
      <label className="mt-3 block text-[12px] font-semibold text-muted-foreground">
        Guests
        <select value={numberOfGuests} onChange={(event) => onGuestsChange(Number(event.target.value))} className="field-control mt-1 h-10 text-[13px]">
          {[1, 2, 3, 4].map((guests) => (
            <option key={guests} value={guests}>{guests} {guests === 1 ? "Guest" : "Guests"}</option>
          ))}
        </select>
      </label>
      <div className="mt-4 border-t border-border pt-4">
        <p className="flex justify-between text-[13px] text-muted-foreground"><span>Base {nights} nights</span><span>{formatCurrency(lowestPrice * nights)}</span></p>
        <p className="mt-1 flex justify-between text-[13px] text-muted-foreground"><span>Taxes</span><span>{formatCurrency(Math.round(lowestPrice * nights * 0.15))}</span></p>
        <p className="mt-3 flex justify-between text-[18px] font-bold text-foreground"><span>Total</span><span>{formatCurrency(Math.round(lowestPrice * nights * 1.15))}</span></p>
      </div>
      {availabilityMessage && (
        <p className={`mt-3 text-[12px] ${availabilityConfirmed ? "text-green-700 dark:text-green-200" : "text-red-600 dark:text-red-300"}`}>
          {availabilityMessage}
        </p>
      )}
      {error && <ErrorMessage message={error} className="mt-3 text-[12px] text-red-600 dark:text-red-300" />}
      <button type="button" onClick={onCheckAvailability} disabled={availabilityLoading} className="mt-4 h-10 w-full rounded-[10px] border border-border text-[13px] font-semibold text-brand-accent-text disabled:opacity-50">
        {availabilityLoading ? "Checking..." : "Check availability"}
      </button>
      <button type="button" onClick={onBooking} disabled={bookingLoading} className="mt-2 h-10 w-full rounded-[10px] bg-brand-primary dark:text-brand-primary-foreground text-[14px] font-semibold text-white disabled:opacity-50">
        {bookingLoading ? "Submitting..." : "Reserve Now"}
      </button>
      <p className="mt-3 text-[11px] text-muted-foreground">No payment will be taken until you confirm.</p>
    </aside>
  );
}
