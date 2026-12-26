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
            className="text-[11px] font-semibold text-[#f97316] hover:text-[#fb923c]"
          >
            View All Bookings →
          </Link>
        )}
      </div>
      <div className="overflow-hidden rounded-[12px] border border-[#e4e4e7] bg-white">
        {bookings.length === 0 ? (
          <EmptyState
            title="No bookings yet"
            message="Recent bookings will appear here."
            className="px-6 py-12 text-center"
            messageClassName="mt-1 text-sm text-[#71717a]"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[11px]">
              <caption className="sr-only">Recent booking activity</caption>
              <thead className="bg-[#fafafa] text-[#52525b]">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Hotel</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Check-in</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Check-out</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Total Price</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f4f4f5]">
                {bookings.map((booking) => (
                  <tr key={booking.id} className="transition-colors hover:bg-[#fafafa]">
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#18181b]">
                      {booking.hotelName}
                      <span className="sr-only">, room </span>
                      <span className="sr-only">{booking.roomNumber}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[#52525b]">
                      {formatBookingDate(booking.checkIn)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[#52525b]">
                      {formatBookingDate(booking.checkOut)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <BookingStatusBadge status={booking.status} variant="dashboard" />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-[#18181b]">
                      {formatCurrency(booking.totalPrice)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex justify-end gap-3">
                        {customerView && (
                          <Link
                            to={hotelDetailsPath(booking.hotelId)}
                            className="font-semibold text-[#783200] hover:text-[#c84b09] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c84b09]"
                          >
                            Book Again
                          </Link>
                        )}
                        <Link
                          to={bookingDetailsPath(booking.id)}
                          className="font-semibold text-[#783200] hover:text-[#c84b09] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c84b09]"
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
