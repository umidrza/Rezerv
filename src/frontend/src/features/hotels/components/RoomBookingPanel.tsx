import ErrorMessage from "../../../shared/components/ErrorMessage";
import SuccessMessage from "../../../shared/components/SuccessMessage";
import { formatCurrency } from "../../../shared/lib/formatCurrency";
import { toInputDate } from "../../bookings";
import type { Room } from "../types/room";
import type { RoomType } from "../types/roomType";

interface RoomBookingPanelProps {
  roomType: RoomType;
  rooms: Room[];
  selectedRoomId: string;
  checkIn: string;
  checkOut: string;
  numberOfGuests: number;
  nights: number;
  estimatedTotal: number;
  availabilityLoading: boolean;
  availabilityConfirmed: boolean;
  availabilityMessage: string;
  bookingLoading: boolean;
  submitError: string;
  onSelectedRoomChange: (roomId: string) => void;
  onCheckInChange: (value: string) => void;
  onCheckOutChange: (value: string) => void;
  onGuestsChange: (value: number) => void;
  onCheckAvailability: () => void;
  onBooking: () => void;
}

export default function RoomBookingPanel({
  roomType,
  rooms,
  selectedRoomId,
  checkIn,
  checkOut,
  numberOfGuests,
  nights,
  estimatedTotal,
  availabilityLoading,
  availabilityConfirmed,
  availabilityMessage,
  bookingLoading,
  submitError,
  onSelectedRoomChange,
  onCheckInChange,
  onCheckOutChange,
  onGuestsChange,
  onCheckAvailability,
  onBooking,
}: RoomBookingPanelProps) {
  return (
    <aside className="h-fit rounded-[16px] border border-border bg-card p-6 lg:col-span-4 lg:sticky lg:top-24">
      <p className="text-[18px] font-semibold text-foreground">
        {formatCurrency(roomType.pricePerNight)} <span className="text-[12px] font-normal text-muted-foreground">/ night</span>
      </p>
      {rooms.length > 1 && (
        <label htmlFor="room-details-room" className="mt-4 block text-[12px] font-semibold text-muted-foreground">
          Room
          <select
            id="room-details-room"
            value={selectedRoomId}
            onChange={(event) => onSelectedRoomChange(event.target.value)}
            className="field-control mt-1 h-10 text-[13px]"
          >
            {rooms.map((room) => <option key={room.id} value={room.id}>Room {room.roomNumber}</option>)}
          </select>
        </label>
      )}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <label htmlFor="room-details-check-in" className="text-[12px] font-semibold text-muted-foreground">
          Check-in
          <input
            id="room-details-check-in"
            type="date"
            min={toInputDate(new Date())}
            value={checkIn}
            onChange={(event) => onCheckInChange(event.target.value)}
            className="field-control mt-1 h-10 text-[13px]"
          />
        </label>
        <label htmlFor="room-details-check-out" className="text-[12px] font-semibold text-muted-foreground">
          Check-out
          <input
            id="room-details-check-out"
            type="date"
            min={checkIn || toInputDate(new Date())}
            value={checkOut}
            onChange={(event) => onCheckOutChange(event.target.value)}
            className="field-control mt-1 h-10 text-[13px]"
          />
        </label>
      </div>
      <label htmlFor="room-details-guests" className="mt-3 block text-[12px] font-semibold text-muted-foreground">
        Guests
        <input
          id="room-details-guests"
          type="number"
          min={1}
          max={roomType.capacity}
          value={numberOfGuests}
          onChange={(event) => onGuestsChange(Number(event.target.value))}
          className="field-control mt-1 h-10 text-[13px]"
        />
      </label>
      {nights > 0 && (
        <div className="mt-4 border-t border-border pt-4">
          <p className="flex justify-between text-[13px] text-muted-foreground">
            <span>{nights} night(s)</span>
            <span>{formatCurrency(estimatedTotal)}</span>
          </p>
          <p className="mt-2 text-[11px] text-muted-foreground">Estimated total; final confirmed price is provided after availability is confirmed.</p>
        </div>
      )}
      {availabilityMessage && (
        availabilityConfirmed ? (
          <SuccessMessage message={availabilityMessage} className="mt-4 text-[12px] text-green-700 dark:text-green-200" />
        ) : (
          <ErrorMessage message={availabilityMessage} className="mt-4 text-[12px] text-red-600 dark:text-red-300" />
        )
      )}
      {submitError && <ErrorMessage message={submitError} className="mt-4 text-[12px] text-red-600 dark:text-red-300" />}
      <button type="button" onClick={onCheckAvailability} disabled={availabilityLoading} className="mt-4 h-10 w-full rounded-[10px] border border-border text-[13px] font-semibold text-brand-accent-text disabled:opacity-50">
        {availabilityLoading ? "Checking…" : "Check availability"}
      </button>
      <button type="button" onClick={onBooking} disabled={bookingLoading} className="mt-2 h-10 w-full rounded-[10px] bg-brand-primary dark:text-brand-primary-foreground text-[14px] font-semibold text-white disabled:opacity-50">
        {bookingLoading ? "Submitting…" : "Request booking"}
      </button>
    </aside>
  );
}
