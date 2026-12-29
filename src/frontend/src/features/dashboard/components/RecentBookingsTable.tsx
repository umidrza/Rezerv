import { Link } from "react-router";
import { BookingStatusBadge, formatBookingDate } from "../../bookings";
import { formatCurrency } from "../../../shared/lib/formatCurrency";
import EmptyState from "../../../shared/components/EmptyState";
import type { Dashboard } from "../types/dashboard";
import { bookingDetailsPath, hotelDetailsPath, routes } from "../../../shared/routing/routes";

export default function RecentBookingsTable({
  bookings,
  customerView = false,
}: {
  bookings: Dashboard["recentBookings"];
  customerView?: boolean;
}) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[18px] font-bold tracking-[-0.2px] text-white">
          Recent Bookings
        </h2>
        {customerView && (
          <Link
            to={routes.myBookings}
            className="text-[11px] font-semibold text-brand-primary hover:text-brand-primary"
          >
            View All Bookings →
          </Link>
        )}
      </div>
      <div className="overflow-hidden rounded-[12px] border border-border bg-card">
        {bookings.length === 0 ? (
          <EmptyState
            title="No bookings yet"
            message="Recent bookings will appear here."
            className="px-6 py-12 text-center"
            messageClassName="mt-1 text-sm text-muted-foreground"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[11px]">
              <caption className="sr-only">Recent booking activity</caption>
              <thead className="bg-background text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Hotel</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Check-in</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Check-out</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Total Price</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {bookings.map((booking) => (
                  <tr key={booking.id} className="transition-colors hover:bg-background">
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-foreground">
                      {booking.hotelName}
                      <span className="sr-only">, room </span>
                      <span className="sr-only">{booking.roomNumber}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatBookingDate(booking.checkIn)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatBookingDate(booking.checkOut)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <BookingStatusBadge status={booking.status} variant="dashboard" />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-foreground">
                      {formatCurrency(booking.totalPrice)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex justify-end gap-3">
                        {customerView && (
                          <Link
                            to={hotelDetailsPath(booking.hotelId)}
                            className="font-semibold text-brand-accent-text hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                          >
                            Book Again
                          </Link>
                        )}
                        <Link
                          to={bookingDetailsPath(booking.id)}
                          className="font-semibold text-brand-accent-text hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        >
                          Details
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
