
import { useMyBookings } from "../hooks/useMyBookings";
import { useBookingActions } from "../hooks/useBookingActions";

import BookingList from "../components/BookingList";
import BookingCard from "../components/BookingCard";
import EmptyState from "../../../shared/components/EmptyState";
import LoadingState from "../../../shared/components/LoadingState";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import SuccessMessage from "../../../shared/components/SuccessMessage";
import ConfirmDialog from "../../../shared/components/ConfirmDialog";
import { useSearchParams } from "react-router";
import { useState } from "react";
import { CalendarDays, CircleCheck, Clock3, Ban } from "lucide-react";
import { getStatusLabel } from "../utils/bookingUtils";

export default function MyBookingsPage() {
  const [searchParams] = useSearchParams();
  const [cancelBookingId, setCancelBookingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("All");
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("All");
  const [sortBy, setSortBy] = useState("Newest");
  const {
    bookings,
    setBookings,
    loading,
    error: loadingError,
  } = useMyBookings();

  const {
    processingBookingId,
    error: actionError,
    executeAction,
  } = useBookingActions();

  async function handleCancelBooking(bookingId: string) {
    if (processingBookingId !== null) return;
    setCancelBookingId(bookingId);
  }

  async function confirmCancellation() {
    if (!cancelBookingId) return;
    const bookingId = cancelBookingId;
    setCancelBookingId(null);
    const success = await executeAction(bookingId, "cancel");

    if (success) {
      setBookings((current) =>
        current.map((booking) =>
          booking.id === bookingId
            ? { ...booking, status: "Cancelled" }
            : booking
        )
      );
    }
  }

  if (loading) {
    return <LoadingState message="Loading your bookings..." />;
  }

  const labelFor = (booking: (typeof bookings)[number]) => getStatusLabel(booking.status);
  const completedCount = bookings.filter((booking) => labelFor(booking) === "Completed").length;
  const cancelledCount = bookings.filter((booking) => labelFor(booking) === "Cancelled").length;
  const upcomingCount = bookings.filter((booking) =>
    ["Submitted", "Approved"].includes(labelFor(booking))
  ).length;

  const locations = Array.from(new Set(
    bookings.map((booking) => booking.hotelName).filter(Boolean),
  ));

  const visibleBookings = bookings
    .filter((booking) => {
      const label = labelFor(booking);
      if (activeTab === "Upcoming" && !["Submitted", "Approved"].includes(label)) return false;
      if (activeTab === "Completed" && label !== "Completed") return false;
      if (activeTab === "Cancelled" && label !== "Cancelled") return false;
      if (location !== "All" && booking.hotelName !== location) return false;
      if (search && !`${booking.hotelName} ${booking.roomTypeName} ${booking.roomNumber} ${booking.id}`
        .toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "Check-in") {
        return a.checkIn.localeCompare(b.checkIn);
      }
      return b.createdAt.localeCompare(a.createdAt);
    });

  return (
    <div className="min-h-screen bg-background px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[1350px]">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-[24px] font-bold tracking-[-0.35px] text-foreground">My Bookings</h1>
            <p className="mt-1 text-[12px] text-muted-foreground">View and manage all your hotel reservations in one place.</p>
          </div>
          <a href="/hotels" className="hidden rounded-[8px] bg-brand-primary dark:text-brand-primary-foreground px-4 py-2.5 text-[12px] font-bold text-white hover:bg-brand-primary-dark sm:inline-flex">
            Find Hotels
          </a>
        </div>

        {(loadingError || actionError) && (
          <div className="mt-5">
            <ErrorMessage message={loadingError || actionError} />
          </div>
        )}

      {searchParams.get("payment") === "success" && (
        <SuccessMessage
          message="Checkout completed. Your booking request remains submitted and awaits hotel manager approval."
          className="mt-5 rounded-lg bg-green-100 dark:bg-green-950 p-4 text-green-700 dark:text-green-200"
        />
      )}

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {([
            ["Total Bookings", bookings.length, CalendarDays],
            ["Upcoming", upcomingCount, Clock3],
            ["Completed", completedCount, CircleCheck],
            ["Cancelled", cancelledCount, Ban],
          ] as const).map(([label, value, Icon]) => (
            <div key={label} className="flex min-h-[72px] items-center justify-between rounded-[10px] border border-border bg-card px-4 py-3">
              <div>
                <p className="text-[11px] text-muted-foreground">{label}</p>
                <p className="mt-1 text-[22px] font-bold leading-7 text-foreground">{value}</p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-subtle text-brand-accent-text">
                <Icon size={16} aria-hidden="true" />
              </span>
            </div>
          ))}
        </div>

        <section className="mt-4 rounded-[10px] border border-border bg-card">
          <div className="flex gap-2 overflow-x-auto border-b border-border px-4 py-2">
            {[
              ["All bookings", "All", bookings.length],
              ["Upcoming", "Upcoming", upcomingCount],
              ["Completed", "Completed", completedCount],
              ["Cancelled", "Cancelled", cancelledCount],
            ].map(([label, value, count]) => (
              <button
                key={value as string}
                type="button"
                onClick={() => setActiveTab(value as string)}
                className={`relative shrink-0 rounded-full px-3 py-1.5 text-[10px] font-semibold transition-colors ${activeTab === value ? "bg-brand-primary dark:text-brand-primary-foreground text-white" : "text-muted-foreground hover:bg-background hover:text-foreground"}`}
              >
                {label as string} ({count as number})
              </button>
            ))}
          </div>
          <div className="grid gap-3 p-4 md:grid-cols-[minmax(180px,1fr)_150px_150px_auto]">
            <label className="text-[10px] font-semibold text-muted-foreground">Search hotel or reference
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Hotel or booking reference" className="field-control mt-1 h-10 text-[11px]" />
            </label>
            <label className="text-[10px] font-semibold text-muted-foreground">Hotel
              <select value={location} onChange={(event) => setLocation(event.target.value)} className="field-control mt-1 h-10 text-[11px]">
                <option value="All">All Locations</option>
                {locations.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label className="text-[10px] font-semibold text-muted-foreground">Sort by
              <select value={sortBy} onChange={(event) => setSortBy(event.target.value)} className="field-control mt-1 h-10 text-[11px]">
                <option>Newest first</option>
                <option>Check-in</option>
              </select>
            </label>
            <button type="button" onClick={() => { setSearch(""); setLocation("All"); setSortBy("Newest"); }} className="mt-auto h-10 rounded-[8px] border border-border px-3 text-[11px] font-semibold text-muted-foreground hover:bg-background">
              Clear Filters
            </button>
          </div>
        </section>

      {bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          message="Your bookings will appear here after you submit a booking request."
          className="mt-4 rounded-xl border border-border bg-card p-8 text-center"
          messageClassName="mt-2 text-muted-foreground"
        />
      ) : visibleBookings.length === 0 ? (
        <EmptyState
          title="No matching bookings"
          message="Try changing your search or filters."
          className="mt-4 rounded-xl border border-border bg-card p-8 text-center"
        />
      ) : (
        <BookingList className="mt-4 space-y-4">
          {visibleBookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onCancel={handleCancelBooking}
              isCancelling={processingBookingId === booking.id}
              disabled={processingBookingId !== null}
            />
          ))}
        </BookingList>
      )}
      <ConfirmDialog
        open={cancelBookingId !== null}
        title="Cancel this booking?"
        description="The booking will be cancelled and any eligible payment refund may be processed."
        confirmLabel="Cancel booking"
        tone="danger"
        onCancel={() => setCancelBookingId(null)}
        onConfirm={() => void confirmCancellation()}
      />
      </div>
    </div>
  );
}
