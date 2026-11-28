
import {
  type BookingStatusStyleVariant,
  getStatusLabel,
  getStatusStyle,
} from "../utils/bookingUtils";

interface BookingStatusBadgeProps {
  status: string | number;
  variant?: BookingStatusStyleVariant;
}

export default function BookingStatusBadge({
  status,
  variant = "default",
}: BookingStatusBadgeProps) {
  const label = getStatusLabel(status);
  const dashboardStyle = variant === "dashboard";

  return (
    <span
      className={`${dashboardStyle ? "inline-flex text-xs font-semibold" : "text-sm font-medium"} rounded-full px-3 py-1 ${getStatusStyle(label, variant)}`}
    >
      {label}
    </span>
  );
}
