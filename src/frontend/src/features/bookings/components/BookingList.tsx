
import type { ReactNode } from "react";

interface BookingListProps {
  children: ReactNode;
  className?: string;
}

export default function BookingList({
  children,
  className = "",
}: BookingListProps) {
  return <div className={`space-y-4 ${className}`}>{children}</div>;
}
