
import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { Download, Plus, Search } from "lucide-react";

import { useHotelBookings } from "../hooks/useHotelBookings";
import { useBookingActions } from "../hooks/useBookingActions";

import BookingStatusBadge from "../components/BookingStatusBadge";
import LoadingState from "../../../shared/components/LoadingState";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import SuccessMessage from "../../../shared/components/SuccessMessage";
import ConfirmDialog from "../../../shared/components/ConfirmDialog";
import {
    calculateNights,
    formatBookingDate,
    getStatusLabel,
    isSubmittedStatus,
} from "../utils/bookingUtils";
import EmptyState from "../../../shared/components/EmptyState";
import { formatCurrency } from "../../../shared/lib/formatCurrency";
import type { Booking } from "../types/booking";
import {
    hotelDetailsPath,
} from "../../../shared/routing/routes";

type ReservationFilter =
    | "All"
    | "Confirmed"
    | "Pending"
    | "Completed"
    | "Cancelled";

const FILTERS: ReservationFilter[] = [
    "All",
    "Confirmed",
    "Pending",
    "Completed",
    "Cancelled",
];

function matchesFilter(booking: Booking, filter: ReservationFilter) {
    const status = getStatusLabel(booking.status);

    if (filter === "All") return true;
    if (filter === "Confirmed") return status === "Approved";
    if (filter === "Pending") return status === "Submitted";
    if (filter === "Completed") return status === "Completed";
    return status === "Cancelled";
}

function toInputDate(date: Date) {
    const offset = date.getTimezoneOffset();
    return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
}

export default function HotelBookingsPage() {
    const [successMessage, setSuccessMessage] = useState("");
    const [rejectBookingId, setRejectBookingId] = useState<string | null>(null);
    const [activeFilter, setActiveFilter] = useState<ReservationFilter>("All");
    const [searchTerm, setSearchTerm] = useState("");
    const [dateFilter, setDateFilter] = useState("");
    const { hotelId } = useParams<{ hotelId: string }>();
    const {
        bookings,
        setBookings,
        loading,
        error: loadingError,
    } = useHotelBookings(hotelId);

    const {
        processingBookingId,
        processingAction,
        error: actionError,
        executeAction,
    } = useBookingActions();

    async function handleAction(
        bookingId: string,
        action: "approve" | "reject"
    ) {
        if (processingBookingId !== null) return;

        if (action === "reject") {
            setRejectBookingId(bookingId);
            return;
        }

        await executeBookingAction(bookingId, action);
    }

    async function executeBookingAction(
        bookingId: string,
        action: "approve" | "reject"
    ) {
        setSuccessMessage("");
        const success = await executeAction(bookingId, action);

        if (success) {
            setBookings((current) =>
                current.map((booking) =>
                    booking.id === bookingId
                        ? {
                            ...booking,
                            status: action === "approve"
                                ? "Approved"
                                : "Rejected",
                        }
                        : booking
                )
            );
            setSuccessMessage(action === "approve"
                ? "Booking accepted successfully."
                : "Booking rejected successfully.");
        }
    }

    async function confirmRejection() {
        if (!rejectBookingId) return;
        const bookingId = rejectBookingId;
        setRejectBookingId(null);
        await executeBookingAction(bookingId, "reject");
    }

    const filteredBookings = useMemo(() => {
        const normalizedSearch = searchTerm.trim().toLowerCase();

        return bookings.filter((booking) => {
            if (!matchesFilter(booking, activeFilter)) return false;

            if (
                normalizedSearch &&
                ![
                    booking.id,
                    booking.hotelName,
                    booking.roomNumber,
                    booking.roomTypeName,
                ].some((value) =>
                    value.toLowerCase().includes(normalizedSearch),
                )
            ) {
                return false;
            }

            if (
                dateFilter &&
                booking.checkIn.slice(0, 10) !== dateFilter
            ) {
                return false;
            }

            return true;
        });
    }, [activeFilter, bookings, dateFilter, searchTerm]);

    const today = toInputDate(new Date());
    const arrivingToday = bookings.filter(
        (booking) =>
            booking.checkIn.slice(0, 10) === today &&
            getStatusLabel(booking.status) === "Approved",
    ).length;
    const inHouseGuests = bookings
        .filter((booking) => {
            const status = getStatusLabel(booking.status);
            return (
                status === "Approved" &&
                booking.checkIn.slice(0, 10) <= today &&
                booking.checkOut.slice(0, 10) >= today
            );
        })
        .reduce((total, booking) => total + booking.numberOfGuests, 0);
    const pendingCount = bookings.filter((booking) =>
        isSubmittedStatus(booking.status),
    ).length;
    const todaysRevenue = bookings
        .filter((booking) =>
            booking.paymentStatus === "Paid" &&
            booking.checkIn.slice(0, 10) === today,
        )
        .reduce((total, booking) => total + booking.totalPrice, 0);

    function exportReservations() {
        const header = [
            "Booking ID",
            "Hotel",
            "Room",
            "Room Type",
            "Check-in",
            "Check-out",
            "Guests",
            "Total",
            "Status",
        ];
        const rows = filteredBookings.map((booking) => [
            booking.id,
            booking.hotelName,
            booking.roomNumber,
            booking.roomTypeName,
            formatBookingDate(booking.checkIn),
            formatBookingDate(booking.checkOut),
            String(booking.numberOfGuests),
            formatCurrency(booking.totalPrice),
            getStatusLabel(booking.status),
        ]);
        const csv = [header, ...rows]
            .map((row) =>
                row
                    .map((value) =>
                        `"${value.replaceAll('"', '""')}"`,
                    )
                    .join(","),
            )
            .join("\n");
        const url = URL.createObjectURL(
            new Blob([csv], { type: "text/csv;charset=utf-8" }),
        );
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = "reservations.csv";
        anchor.click();
        URL.revokeObjectURL(url);
    }

    if (loading) {
        return <LoadingState message="Loading hotel bookings..." />;
    }

    return (
        <div className="min-h-[calc(100vh-64px)] bg-background">
            <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
                <header className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-[22px] font-bold leading-7 tracking-[-0.35px] text-foreground sm:text-[24px]">
                            Hotel Bookings
                        </h1>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                            Manage incoming guest stays, room assignments, and check-ins at this hotel.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={exportReservations}
                            disabled={filteredBookings.length === 0}
                            className="inline-flex h-9 items-center gap-2 rounded-[8px] border border-border bg-card px-3 text-[11px] font-semibold text-muted-foreground shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:bg-background disabled:opacity-50"
                        >
                            <Download size={13} aria-hidden="true" />
                            Export
                        </button>
                        {hotelId && (
                            <Link
                                to={hotelDetailsPath(hotelId)}
                                className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-brand-primary dark:text-brand-primary-foreground px-3 text-[11px] font-bold text-white hover:bg-brand-primary-dark"
                            >
                                <Plus size={13} aria-hidden="true" />
                                Walk-in Booking
                            </Link>
                        )}
                    </div>
                </header>

                <ErrorMessage
                    message={loadingError || actionError}
                    className="mt-4"
                />
                <div className="mt-3">
                    <SuccessMessage message={successMessage} />
                </div>

                <section
                    aria-label="Reservation overview"
                    className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4"
                >
                    {[
                        {
                            label: "Arriving today",
                            value: arrivingToday.toLocaleString(),
                            hint: "Confirmed arrivals",
                        },
                        {
                            label: "In-house guests",
                            value: inHouseGuests.toLocaleString(),
                            hint: "Current occupancy",
                        },
                        {
                            label: "Pending action",
                            value: pendingCount.toLocaleString(),
                            hint: "Awaiting confirmation",
                        },
                        {
                            label: "Today's revenue",
                            value: formatCurrency(todaysRevenue),
                            hint: "Paid reservations",
                        },
                    ].map((stat) => (
                        <article
                            key={stat.label}
                            className="min-h-[88px] rounded-[12px] border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                        >
                            <p className="text-[9px] font-bold uppercase tracking-[0.04em] text-muted-foreground">
                                {stat.label}
                            </p>
                            <p className="mt-2 text-[20px] font-bold leading-6 tracking-[-0.35px] text-foreground">
                                {stat.value}
                            </p>
                            <p className="mt-1 text-[9px] font-semibold text-brand-accent-text">
                                {stat.hint}
                            </p>
                        </article>
                    ))}
                </section>

                <section className="mt-4 rounded-[12px] border border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
                        <div className="flex max-w-full flex-wrap items-center gap-1" aria-label="Filter bookings">
                            {FILTERS.map((filter) => (
                                <button
                                    key={filter}
                                    type="button"
                                    aria-pressed={activeFilter === filter}
                                    onClick={() => setActiveFilter(filter)}
                                    className={`h-8 rounded-[8px] px-3 text-[10px] font-semibold transition ${
                                        activeFilter === filter
                                            ? "bg-brand-subtle text-brand-accent-text"
                                            : "text-muted-foreground hover:bg-surface-hover"
                                    }`}
                                >
                                    {filter}
                                </button>
                            ))}
                        </div>
                        <div className="flex w-full items-center gap-2 sm:w-auto">
                            <label className="relative min-w-0 flex-1 sm:w-[220px]">
                                <span className="sr-only">Search reservations</span>
                                <Search
                                    size={13}
                                    aria-hidden="true"
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                                />
                                <input
                                    type="search"
                                    value={searchTerm}
                                    onChange={(event) => setSearchTerm(event.target.value)}
                                    placeholder="Search guest, room, or RZ ID"
                                    className="h-8 w-full rounded-[8px] border border-border bg-background pl-8 pr-3 text-[10px] text-foreground outline-none placeholder:text-muted-foreground focus:border-brand-primary"
                                />
                            </label>
                            <label>
                                <span className="sr-only">Filter by check-in date</span>
                                <input
                                    type="date"
                                    value={dateFilter}
                                    onChange={(event) => setDateFilter(event.target.value)}
                                    className="h-8 rounded-[8px] border border-border bg-card px-2 text-[10px] text-muted-foreground outline-none focus:border-brand-primary"
                                />
                            </label>
                        </div>
                    </div>

                    {bookings.length === 0 ? (
                        <EmptyState
                            title="No booking requests yet"
                            message="New reservations for this property will appear here."
                            className="px-6 py-12 text-center"
                        />
                    ) : filteredBookings.length === 0 ? (
                        <EmptyState
                            title="No reservations match"
                            message="Try a different status, search, or check-in date."
                            className="px-6 py-12 text-center"
                        />
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[820px] text-left">
                                <caption className="sr-only">Hotel reservations</caption>
                                <thead>
                                    <tr className="h-9 border-b border-border bg-background text-[9px] font-bold uppercase tracking-[0.02em] text-muted-foreground">
                                        <th scope="col" className="px-4">Booking ID</th>
                                        <th scope="col" className="px-3">Guest</th>
                                        <th scope="col" className="px-3">Room unit</th>
                                        <th scope="col" className="px-3">Stay dates</th>
                                        <th scope="col" className="px-3">Total</th>
                                        <th scope="col" className="px-3">Status</th>
                                        <th scope="col" className="px-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {filteredBookings.map((booking) => {
                                        const nights = calculateNights(
                                            booking.checkIn,
                                            booking.checkOut,
                                        );

                                        return (
                                            <tr key={booking.id} className="text-[10px] hover:bg-background">
                                                <td className="whitespace-nowrap px-4 py-3 font-bold text-brand-accent-text">
                                                    RZ-{booking.id.slice(-6).toUpperCase()}
                                                </td>
                                                <td className="px-3 py-3">
                                                    <p className="font-semibold text-foreground">Guest</p>
                                                    <p className="mt-0.5 text-[9px] text-muted-foreground">
                                                        {booking.numberOfGuests}{" "}
                                                        {booking.numberOfGuests === 1 ? "adult" : "guests"}
                                                    </p>
                                                    <p className="mt-0.5 text-[9px] text-muted-foreground">
                                                        {booking.hotelName}
                                                    </p>
                                                </td>
                                                <td className="px-3 py-3">
                                                    <p className="font-semibold text-foreground">
                                                        {booking.roomTypeName}
                                                    </p>
                                                    <p className="mt-0.5 text-[9px] text-muted-foreground">
                                                        Unit {booking.roomNumber}
                                                    </p>
                                                </td>
                                                <td className="whitespace-nowrap px-3 py-3">
                                                    <p className="font-semibold text-muted-foreground">
                                                        {formatBookingDate(booking.checkIn)} -{" "}
                                                        {formatBookingDate(booking.checkOut)}
                                                    </p>
                                                    <p className="mt-0.5 text-[9px] text-muted-foreground">
                                                        {nights} {nights === 1 ? "night" : "nights"}
                                                    </p>
                                                </td>
                                                <td className="whitespace-nowrap px-3 py-3">
                                                    <p className="font-bold text-foreground">
                                                        {formatCurrency(booking.totalPrice)}
                                                    </p>
                                                    <p className="mt-0.5 text-[9px] text-muted-foreground">
                                                        {booking.paymentStatus === "Paid"
                                                            ? "Paid online"
                                                            : booking.paymentStatus}
                                                    </p>
                                                </td>
                                                <td className="whitespace-nowrap px-3 py-3">
                                                    <BookingStatusBadge
                                                        status={booking.status}
                                                        variant="dashboard"
                                                    />
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3">
                                                    <div className="flex justify-end gap-2">
                                                        {isSubmittedStatus(booking.status) ? (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        void handleAction(
                                                                            booking.id,
                                                                            "approve",
                                                                        )
                                                                    }
                                                                    disabled={processingBookingId !== null}
                                                                    className="h-7 rounded-[7px] bg-brand-primary dark:text-brand-primary-foreground px-3 text-[9px] font-bold text-white hover:bg-brand-primary-dark disabled:opacity-50"
                                                                >
                                                                    {processingBookingId === booking.id &&
                                                                    processingAction === "approve"
                                                                        ? "Approving..."
                                                                        : "Accept"}
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        void handleAction(
                                                                            booking.id,
                                                                            "reject",
                                                                        )
                                                                    }
                                                                    disabled={processingBookingId !== null}
                                                                    className="h-7 rounded-[7px] border border-destructive bg-card px-3 text-[9px] font-bold text-destructive hover:bg-red-50 dark:hover:bg-red-950 disabled:opacity-50"
                                                                >
                                                                    Reject
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <Link
                                                                to={`/bookings/${encodeURIComponent(booking.id)}`}
                                                                className="inline-flex h-7 items-center rounded-[7px] border border-border px-3 text-[9px] font-bold text-muted-foreground hover:bg-surface-hover"
                                                            >
                                                                Details
                                                            </Link>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>
            <ConfirmDialog
                open={rejectBookingId !== null}
                title="Reject this booking?"
                description="The customer will be notified that this booking request was rejected."
                confirmLabel="Reject booking"
                tone="danger"
                onCancel={() => setRejectBookingId(null)}
                onConfirm={() => void confirmRejection()}
            />
        </div>
    );
}
