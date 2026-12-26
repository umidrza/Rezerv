import { BookingStatusBadge } from "../../features/bookings";
import { formatBookingDate } from "../../features/bookings";
import { formatCurrency } from "../../utils/formatCurrency";
import EmptyState from "../../components/EmptyState";
import type { Dashboard } from "../../types/dashboard";

export default function RecentBookingsTable({ bookings }: { bookings: Dashboard["recentBookings"] }) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Recent Bookings</h2>
          <p className="mt-1 text-sm text-slate-500">Latest booking activity</p>
        </div>
        <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">{bookings.length} bookings</span>
      </div>
      {bookings.length === 0 ? (
        <EmptyState title="No bookings yet" message="Recent bookings will appear here." className="px-6 py-16 text-center" messageClassName="mt-1 text-sm text-slate-500" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Recent booking activity</caption>
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="px-6 py-4 font-semibold">Hotel</th>
                <th scope="col" className="px-6 py-4 font-semibold">Room</th>
                <th scope="col" className="px-6 py-4 font-semibold">Check-in</th>
                <th scope="col" className="px-6 py-4 font-semibold">Check-out</th>
                <th scope="col" className="px-6 py-4 font-semibold">Total</th>
                <th scope="col" className="px-6 py-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((booking) => (
                <tr key={booking.id} className="transition-colors hover:bg-slate-50">
                  <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-900">{booking.hotelName}</td>
                  <td className="whitespace-nowrap px-6 py-4 text-slate-600">{booking.roomNumber}</td>
                  <td className="whitespace-nowrap px-6 py-4 text-slate-600">{formatBookingDate(booking.checkIn)}</td>
                  <td className="whitespace-nowrap px-6 py-4 text-slate-600">{formatBookingDate(booking.checkOut)}</td>
                  <td className="whitespace-nowrap px-6 py-4 font-semibold text-slate-900">{formatCurrency(booking.totalPrice)}</td>
                  <td className="whitespace-nowrap px-6 py-4"><BookingStatusBadge status={booking.status} variant="dashboard" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
