import type { Hotel } from "../types/hotel";

interface HotelSelectorProps {
  hotels: Hotel[];
  selectedHotelId: string;
  id: string;
  onChange: (hotelId: string) => void;
}

export default function HotelSelector({
  hotels,
  selectedHotelId,
  id,
  onChange,
}: HotelSelectorProps) {
  if (hotels.length <= 1) return null;

  return (
    <div className="mb-5 flex flex-wrap items-center gap-3">
      <label
        htmlFor={id}
        className="text-xs font-semibold text-muted-foreground"
      >
        Hotel
      </label>
      <select
        id={id}
        value={selectedHotelId}
        onChange={(event) => onChange(event.target.value)}
        className="field-control min-w-56 max-w-full"
      >
        {hotels.map((hotel) => (
          <option key={hotel.id} value={hotel.id}>
            {hotel.name}
          </option>
        ))}
      </select>
    </div>
  );
}
