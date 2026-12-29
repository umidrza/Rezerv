import {
    ArrowUpRight,
    BedDouble,
    Building2,
    CalendarCheck,
    CalendarDays,
    CheckCircle2,
    CircleDollarSign,
    LogIn,
    MessageSquareQuote,
    Star,
} from "lucide-react";
import { Link } from "react-router";
import { formatCurrency } from "../../../shared/lib/formatCurrency";
import { routes, hotelBookingsPath } from "../../../shared/routing/routes";
import EmptyState from "../../../shared/components/EmptyState";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import type { Dashboard } from "../types/dashboard";

const STATUS_LABELS: Record<string, string> = {
    Draft: "Draft",
    Submitted: "Pending review",
    Approved: "Confirmed",
    Rejected: "Rejected",
    Cancelled: "Cancelled",
    Completed: "Completed",
};

const STATUS_TONES: Record<string, string> = {
    Draft: "bg-muted",
    Submitted: "bg-brand-primary dark:text-brand-primary-foreground",
    Approved: "bg-green-700 dark:bg-green-800",
    Rejected: "bg-red-600",
    Cancelled: "bg-red-600",
    Completed: "bg-green-700 dark:bg-green-800",
};

export default function ManagerDashboard({
    name,
    dashboard,
}: {
    name: string;
    dashboard: Dashboard;
}) {
    const analytics = dashboard.managerAnalytics;

    if (!analytics) {
        return (
            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <ErrorMessage
                    message="Manager analytics are unavailable."
                    className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 p-4 text-sm text-red-600 dark:text-red-300"
                    ariaLive="assertive"
                />
            </div>
        );
    }

    const bookingTotal = analytics.bookingStatuses.reduce(
        (total, status) => total + status.count,
        0,
    );
    const occupancy = analytics.activeRooms > 0
        ? (analytics.occupiedRooms / analytics.activeRooms) * 100
        : 0;
    const recentHotelId = analytics.recentReservations[0]?.hotelId;
    const metrics = [
        {
            label: "Total hotels",
            value: dashboard.totalHotels.toLocaleString(),
            detail: "Assigned portfolio",
            icon: Building2,
            tone: "text-brand-primary",
        },
        {
            label: "Active hotels",
            value: dashboard.activeHotels.toLocaleString(),
            detail: "Accepting bookings",
            icon: CheckCircle2,
            tone: "text-green-700 dark:text-green-300",
        },
        {
            label: "Total rooms",
            value: analytics.totalRooms.toLocaleString(),
            detail: `${analytics.activeRooms.toLocaleString()} active`,
            icon: BedDouble,
            tone: "text-brand-primary",
        },
        {
            label: "Active bookings",
            value: analytics.activeBookings.toLocaleString(),
            detail: "Submitted or confirmed",
            icon: CalendarCheck,
            tone: "text-brand-primary",
        },
        {
            label: "Check-ins today",
            value: analytics.checkInsToday.toLocaleString(),
            detail: "UTC reporting date",
            icon: LogIn,
            tone: "text-brand-primary",
        },
        {
            label: "Monthly revenue",
            value: formatCurrency(analytics.monthlyRevenue),
            detail: "Net of recorded refunds",
            icon: CircleDollarSign,
            tone: "text-brand-primary",
        },
    ];

    return (
        <div className="min-h-screen bg-background">
            <div className="mx-auto w-full max-w-[1350px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="text-sm font-semibold text-brand-accent-text">
                            Manager portfolio
                        </p>
                        <h1 className="mt-1 text-3xl font-bold tracking-[-0.5px] text-foreground sm:text-4xl">
                            Welcome back, {name || "Manager"}
                        </h1>
                        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                            Monitor reservations, room occupancy, and net revenue across your assigned hotels.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Link
                            to={routes.myHotels}
                            className="inline-flex items-center gap-2 rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        >
                            Manage hotels
                            <ArrowUpRight size={15} aria-hidden="true" />
                        </Link>
                        {recentHotelId && (
                            <Link
                                to={hotelBookingsPath(recentHotelId)}
                                className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                            >
                                View reservations
                                <ArrowUpRight size={15} aria-hidden="true" />
                            </Link>
                        )}
                    </div>
                </div>

                <div className="rounded-xl border border-border bg-brand-subtle px-4 py-3 text-sm text-brand-accent-text">
                    Portfolio-wide reporting · check-ins and occupancy use the current UTC date.
                </div>

                <section aria-label="Portfolio statistics" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
                    {metrics.map((metric) => (
                        <article
                            key={metric.label}
                            className="min-h-[96px] rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <p className="text-sm font-medium text-muted-foreground">{metric.label}</p>
                                <metric.icon className={metric.tone} size={19} aria-hidden="true" />
                            </div>
                            <p className="mt-4 break-words text-2xl font-bold tracking-[-0.3px] text-foreground">
                                {metric.value}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">{metric.detail}</p>
                        </article>
                    ))}
                </section>

                <section className="grid gap-4 xl:grid-cols-12">
                    <RevenueTrend metrics={analytics.monthlyMetrics} />
                    <OccupancyAndStatus
                        occupancy={occupancy}
                        occupiedRooms={analytics.occupiedRooms}
                        activeRooms={analytics.activeRooms}
                        statuses={analytics.bookingStatuses}
                        totalBookings={bookingTotal}
                        averageBookingValue={analytics.averageBookingValue}
                    />
                </section>

                <RecentReservations reservations={analytics.recentReservations} />

                <section className="grid gap-4 xl:grid-cols-2">
                    <RoomTypes roomTypes={analytics.mostBookedRoomTypes} />
                    <RecentReviews
                        reviews={analytics.recentReviews}
                        averageRating={analytics.averageReviewRating}
                        reviewCount={analytics.totalReviewCount}
                    />
                </section>
            </div>
        </div>
    );
}

function RevenueTrend({
    metrics,
}: {
    metrics: NonNullable<Dashboard["managerAnalytics"]>["monthlyMetrics"];
}) {
    const maxRevenue = Math.max(...metrics.map((month) => month.revenue), 1);

    return (
        <section className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] xl:col-span-8">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="text-xl font-bold tracking-[-0.3px] text-foreground">
                        Reservations &amp; revenue trend
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Monthly booking volume and net revenue · last 6 months
                    </p>
                </div>
                <span className="rounded-full bg-brand-subtle px-3 py-1.5 text-xs font-semibold text-brand-accent-text">
                    UTC months
                </span>
            </div>

            {metrics.length === 0 ? (
                <EmptyState
                    title="No monthly activity"
                    message="Booking and revenue trends will appear here when activity is recorded."
                    className="mt-5 rounded-lg border border-border bg-background p-6 text-center"
                    messageClassName="mt-1 text-sm text-muted-foreground"
                />
            ) : (
                <>
                    <div
                        className="mt-6 grid h-64 grid-cols-6 items-end gap-3 border-b border-border px-1 pb-2 sm:gap-5"
                        role="img"
                        aria-label="Net revenue by booking creation month for the last six months"
                    >
                        {metrics.map((month) => {
                            const monthDate = new Date(month.month);
                            const height = month.revenue === 0
                                ? 3
                                : Math.max(8, (month.revenue / maxRevenue) * 100);
                            return (
                                <div key={month.month} className="flex h-full min-w-0 flex-col items-center justify-end gap-2">
                                    <span className="max-w-full truncate text-center text-[10px] font-semibold text-muted-foreground">
                                        {formatCurrency(month.revenue)}
                                    </span>
                                    <div
                                        className="w-full max-w-14 rounded-t-md bg-brand-primary dark:text-brand-primary-foreground"
                                        style={{ height: `${height}%` }}
                                        title={`${month.bookingCount} bookings · ${formatCurrency(month.revenue)}`}
                                    />
                                    <span className="text-xs font-medium text-muted-foreground">
                                        {Number.isNaN(monthDate.getTime())
                                            ? "—"
                                            : monthDate.toLocaleDateString("en-US", { month: "short" })}
                                    </span>
                                    <span className="text-[10px] text-muted-foreground">
                                        {month.bookingCount} bookings
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                    <table className="sr-only">
                        <caption>Monthly reservations and net revenue</caption>
                        <thead>
                            <tr>
                                <th scope="col">Month</th>
                                <th scope="col">Bookings</th>
                                <th scope="col">Revenue</th>
                            </tr>
                        </thead>
                        <tbody>
                            {metrics.map((month) => (
                                <tr key={month.month}>
                                    <td>{month.month}</td>
                                    <td>{month.bookingCount}</td>
                                    <td>{formatCurrency(month.revenue)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </>
            )}
        </section>
    );
}

function OccupancyAndStatus({
    occupancy,
    occupiedRooms,
    activeRooms,
    statuses,
    totalBookings,
    averageBookingValue,
}: {
    occupancy: number;
    occupiedRooms: number;
    activeRooms: number;
    statuses: NonNullable<Dashboard["managerAnalytics"]>["bookingStatuses"];
    totalBookings: number;
    averageBookingValue: number;
}) {
    return (
        <section className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] xl:col-span-4">
            <h2 className="text-xl font-bold tracking-[-0.3px] text-foreground">
                Occupancy &amp; status
            </h2>
            <div className="mt-4 rounded-lg bg-brand-subtle p-4">
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <p className="text-sm font-semibold text-brand-accent-text">Portfolio occupancy</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {occupiedRooms} of {activeRooms} active rooms occupied
                        </p>
                    </div>
                    <p className="text-2xl font-bold text-foreground">
                        {activeRooms > 0 ? `${occupancy.toFixed(1)}%` : "—"}
                    </p>
                </div>
            </div>

            <div className="mt-5 space-y-4">
                {statuses.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No booking statuses to report.</p>
                ) : statuses.map((item) => {
                    const percent = totalBookings > 0
                        ? Math.round((item.count / totalBookings) * 100)
                        : 0;
                    return (
                        <div key={item.status}>
                            <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                                <span className="font-medium text-foreground">
                                    {STATUS_LABELS[item.status] ?? item.status}
                                </span>
                                <span className="text-muted-foreground">{percent}%</span>
                            </div>
                            <div
                                className="h-2.5 overflow-hidden rounded-full bg-surface-hover"
                                role="progressbar"
                                aria-label={`${STATUS_LABELS[item.status] ?? item.status} bookings`}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={percent}
                            >
                                <div
                                    className={`h-full rounded-full ${STATUS_TONES[item.status] ?? "bg-brand-primary dark:text-brand-primary-foreground"}`}
                                    style={{ width: `${percent}%` }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                <span className="text-sm font-medium text-muted-foreground">Average booking value</span>
                <span className="font-bold text-foreground">
                    {formatCurrency(averageBookingValue)}
                </span>
            </div>
        </section>
    );
}

function RecentReservations({
    reservations,
}: {
    reservations: NonNullable<Dashboard["managerAnalytics"]>["recentReservations"];
}) {
    return (
        <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h2 className="text-xl font-bold tracking-[-0.3px] text-foreground">
                        Recent reservations
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">Latest activity across assigned hotels</p>
                </div>
                <Link
                    to={routes.myHotels}
                    className="text-sm font-semibold text-brand-primary-dark hover:text-brand-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                    Manage hotels →
                </Link>
            </div>
            {reservations.length === 0 ? (
                <EmptyState
                    title="No reservations yet"
                    message="New reservations for your hotels will appear here."
                    className="rounded-xl border border-border bg-card p-6 text-center"
                    messageClassName="mt-1 text-sm text-muted-foreground"
                />
            ) : (
                <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                    <table className="w-full min-w-[900px] text-left text-sm">
                        <caption className="sr-only">
                            Recent reservations for hotels in your portfolio
                        </caption>
                        <thead className="bg-background text-muted-foreground">
                            <tr>
                                <th scope="col" className="px-4 py-3 font-semibold">Guest</th>
                                <th scope="col" className="px-4 py-3 font-semibold">Hotel</th>
                                <th scope="col" className="px-4 py-3 font-semibold">Room type</th>
                                <th scope="col" className="px-4 py-3 font-semibold">Check-in</th>
                                <th scope="col" className="px-4 py-3 font-semibold">Check-out</th>
                                <th scope="col" className="px-4 py-3 font-semibold">Booking</th>
                                <th scope="col" className="px-4 py-3 font-semibold">Payment</th>
                                <th scope="col" className="px-4 py-3 font-semibold">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {reservations.map((reservation) => (
                                <tr key={reservation.id}>
                                    <td className="px-4 py-3">
                                        <p className="font-semibold text-foreground">{reservation.guestName}</p>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            {reservation.id.slice(0, 8).toUpperCase()}
                                        </p>
                                    </td>
                                    <td className="px-4 py-3 text-foreground">{reservation.hotelName}</td>
                                    <td className="px-4 py-3 text-muted-foreground">{reservation.roomTypeName}</td>
                                    <td className="px-4 py-3 text-muted-foreground">{formatDate(reservation.checkIn)}</td>
                                    <td className="px-4 py-3 text-muted-foreground">{formatDate(reservation.checkOut)}</td>
                                    <td className="px-4 py-3">
                                        <StatusBadge status={reservation.status} />
                                    </td>
                                    <td className="px-4 py-3">
                                        <PaymentBadge status={reservation.paymentStatus} />
                                    </td>
                                    <td className="px-4 py-3">
                                        <Link
                                            to={hotelBookingsPath(reservation.hotelId)}
                                            className="font-semibold text-brand-accent-text hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                                        >
                                            Manage
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}

function RoomTypes({
    roomTypes,
}: {
    roomTypes: NonNullable<Dashboard["managerAnalytics"]>["mostBookedRoomTypes"];
}) {
    return (
        <section className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="flex items-center gap-2">
                <CalendarDays size={18} className="text-brand-primary" aria-hidden="true" />
                <h2 className="text-xl font-bold tracking-[-0.3px] text-foreground">
                    Most booked room types
                </h2>
            </div>
            {roomTypes.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">No room type booking history yet.</p>
            ) : (
                <ul className="mt-4 space-y-3">
                    {roomTypes.map((roomType) => (
                        <li
                            key={`${roomType.hotelId}-${roomType.roomTypeId}`}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background p-4"
                        >
                            <div>
                                <p className="font-semibold text-foreground">{roomType.name}</p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {roomType.hotelName} · {formatCurrency(roomType.pricePerNight)}/night
                                </p>
                            </div>
                            <span className="rounded-full bg-brand-subtle px-3 py-1.5 text-xs font-semibold text-brand-accent-text">
                                {roomType.bookingCount} bookings
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

function RecentReviews({
    reviews,
    averageRating,
    reviewCount,
}: {
    reviews: NonNullable<Dashboard["managerAnalytics"]>["recentReviews"];
    averageRating: number;
    reviewCount: number;
}) {
    return (
        <section className="rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <MessageSquareQuote size={18} className="text-brand-primary" aria-hidden="true" />
                    <h2 className="text-xl font-bold tracking-[-0.3px] text-foreground">
                        Recent guest reviews
                    </h2>
                </div>
                <p className="inline-flex items-center gap-1 font-semibold text-foreground">
                    <Star size={15} className="fill-brand-primary text-brand-primary" aria-hidden="true" />
                    {reviewCount > 0 ? `${averageRating.toFixed(1)} / 5` : "—"}
                </p>
            </div>
            {reviews.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">No guest reviews yet.</p>
            ) : (
                <ul className="mt-4 space-y-3">
                    {reviews.map((review) => (
                        <li key={review.id} className="rounded-lg border border-border bg-background p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="font-semibold text-foreground">
                                    {review.guestName} · {review.hotelName}
                                </p>
                                <span className="rounded-full bg-green-50 dark:bg-green-950 px-2.5 py-1 text-xs font-semibold text-green-800 dark:text-green-200">
                                    {review.rating.toFixed(1)} ★
                                </span>
                            </div>
                            <p className="mt-2 text-sm leading-6 text-muted-foreground">{review.comment}</p>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

function StatusBadge({ status }: { status: string }) {
    const tone = status === "Approved" || status === "Completed"
        ? "bg-green-50 dark:bg-green-950 text-green-800 dark:text-green-200"
        : status === "Submitted"
            ? "bg-brand-subtle text-brand-accent-text"
            : status === "Cancelled" || status === "Rejected"
                ? "bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-200"
                : "bg-muted text-foreground";

    return (
        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>
            {STATUS_LABELS[status] ?? status}
        </span>
    );
}

function PaymentBadge({ status }: { status: string }) {
    const tone = status === "Paid"
        ? "bg-green-50 dark:bg-green-950 text-green-800 dark:text-green-200"
        : status === "PartiallyRefunded"
            ? "bg-brand-subtle text-brand-accent-text"
            : status === "Failed"
                ? "bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-200"
                : "bg-muted text-foreground";

    return (
        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>
            {status.replace(/([a-z])([A-Z])/g, "$1 $2")}
        </span>
    );
}

function formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? "—"
        : date.toLocaleDateString("en-US", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            timeZone: "UTC",
        });
}
