
import FormField from "../../../shared/components/FormField";
import { BOOKING_STATUS_OPTIONS } from "../utils/bookingUtils";

interface BookingFiltersProps {
  status: string;
  onStatusChange: (status: string) => void;
}

export default function BookingFilters({
  status,
  onStatusChange,
}: BookingFiltersProps) {
  return (
    <FormField
      className="mb-6"
      label="Filter by status"
      htmlFor="booking-status"
      labelClassName="mb-2 block text-sm font-medium text-slate-700"
    >
      <select
        id="booking-status"
        value={status}
        onChange={(event) => onStatusChange(event.target.value)}
        className="w-full rounded-lg border border-slate-300 px-3 py-2 sm:w-64"
      >
        {BOOKING_STATUS_OPTIONS.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
    </FormField>
  );
}
