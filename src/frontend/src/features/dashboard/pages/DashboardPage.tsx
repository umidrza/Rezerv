import { useCallback } from "react";
import { Link } from "react-router";
import {
    Ban,
    Building2,
    CalendarDays,
    CircleCheck,
    Clock3,
    MapPin,
    Users,
} from "lucide-react";
import { useAuth } from "../../auth";
import {
    BookingStatusBadge,
    calculateNights,
    formatBookingDate,
    getMyBookings,
    getStatusLabel as getBookingStatusLabel,
} from "../../bookings";
import type { Booking } from "../../bookings";
import {
    getAdminDashboard,
    getManagerDashboard,
    getCustomerDashboard,
} from "../api/dashboardService";
import type { Dashboard } from "../types/dashboard";
import { getMyFavorites } from "../../hotels/api/hotelFavoriteService";
import {
    getHotelById,
    searchHotels,
} from "../../hotels/api/hotelService";
import type { Hotel } from "../../hotels/types/hotel";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import EmptyState from "../../../shared/components/EmptyState";
import LoadingState from "../../../shared/components/LoadingState";
import DashboardHeader from "../components/DashboardHeader";
import DashboardStatistics from "../components/DashboardStatistics";
import ManagerDashboard from "../components/ManagerDashboard";
import RecentBookingsTable from "../components/RecentBookingsTable";
import { formatCurrency } from "../../../shared/lib/formatCurrency";
import { getAssetUrl } from "../../../shared/api/client";
import { bookingDetailsPath, hotelDetailsPath, routes } from "../../../shared/routing/routes";
import { toInputDate } from "../../bookings/utils/bookingUtils";
import { useLowestRoomPrice } from "../../hotels/hooks/useLowestRoomPrice";

const UPCOMING_STATUSES = ["Submitted", "Approved"];

export default function DashboardPage() {
    const { user, isAdmin, isHotelManager, isCustomer } = useAuth();

    const fetchDashboard = useCallback(async () => {
        try {
            if (isAdmin) return await getAdminDashboard();
            if (isHotelManager) return await getManagerDashboard();
            if (isCustomer) return await getCustomerDashboard();
            throw new Error("Unauthorized dashboard access.");
        } catch {
            throw new Error("Failed to load dashboard.");
        }
    }, [isAdmin, isCustomer, isHotelManager]);

    const dashboardState = useAsyncData<Dashboard | null>({
        fetchData: fetchDashboard,
        fallbackError: "Failed to load dashboard.",
        initialData: null,
    });

    const fetchCustomerBookings = useCallback(
        () => (isCustomer ? getMyBookings() : Promise.resolve([])),
        [isCustomer],
    );
    const customerBookingsState = useAsyncData<Booking[]>({
        fetchData: fetchCustomerBookings,
        fallbackError: "Failed to load your bookings.",
        initialData: [],
        enabled: isCustomer,
    });

    const fetchFavorites = useCallback(
        () => (isCustomer ? getMyFavorites() : Promise.resolve([])),
        [isCustomer],
    );
    const favoritesState = useAsyncData<Hotel[]>({
        fetchData: fetchFavorites,
        fallbackError: "Failed to load favorites.",
        initialData: [],
        enabled: isCustomer,
    });

    const fetchRecommendations = useCallback(
        async (signal: AbortSignal) => {
            if (!isCustomer) return [];
            const result = await searchHotels(
                { page: 1, pageSize: 12, sortBy: "AverageRating", sortDescending: true },
                signal,
            );
            return result.items.filter((hotel) => hotel.averageRating > 0);
        },
        [isCustomer],
    );
    const recommendationsState = useAsyncData<Hotel[]>({
        fetchData: fetchRecommendations,
        fallbackError: "Failed to load recommended hotels.",
        initialData: [],
        enabled: isCustomer,
    });

    const dashboard = dashboardState.data;
    const customerBookings = customerBookingsState.data;
    const today = toInputDate(new Date());
    const upcomingBookings = customerBookings
        .filter((booking) =>
            UPCOMING_STATUSES.includes(getBookingStatusLabel(booking.status)) &&
            booking.checkIn.slice(0, 10) >= today,
        )
        .sort((first, second) => first.checkIn.localeCompare(second.checkIn));
    const upcomingBooking = upcomingBookings[0] ?? null;

    if (dashboardState.loading || (isCustomer && customerBookingsState.loading)) {
        return <LoadingState message="Loading dashboard..." />;
    }

    const error = dashboardState.error || customerBookingsState.error;
    if (error || !dashboard) {
        return (
            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <ErrorMessage
                    message={error || "Dashboard data unavailable."}
                    className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                    ariaLive="assertive"
                />
            </div>
        );
    }

    if (isHotelManager) {
        return (
            <ManagerDashboard
                name={user?.name?.trim() || "Manager"}
                dashboard={dashboard}
            />
        );
    }

    const completedCount = customerBookings.filter(
        (booking) => getBookingStatusLabel(booking.status) === "Completed",
    ).length;
    const cancelledCount = customerBookings.filter(
        (booking) => getBookingStatusLabel(booking.status) === "Cancelled",
    ).length;
    const bookingsThisYear = customerBookings.filter(
        (booking) => new Date(booking.createdAt).getFullYear() === new Date().getFullYear(),
    ).length;
    const daysUntilNextStay = upcomingBooking
        ? Math.max(
            0,
            Math.ceil(
                (new Date(`${upcomingBooking.checkIn.slice(0, 10)}T00:00:00`).getTime() -
                    new Date(`${today}T00:00:00`).getTime()) /
                    86400000,
            ),
        )
        : null;

    const statistics = isCustomer
        ? [
            {
                label: "Total Bookings",
                value: customerBookings.length,
                icon: CalendarDays,
                tone: "orange" as const,
                hint: bookingsThisYear > 0 ? `+${bookingsThisYear} this year` : undefined,
            },
            {
                label: "Upcoming Stays",
                value: upcomingBookings.length,
                icon: Clock3,
                tone: "green" as const,
                hint: daysUntilNextStay === null ? undefined : `Next in ${daysUntilNextStay}d`,
            },
            {
                label: "Completed Stays",
                value: completedCount,
                icon: CircleCheck,
                tone: "neutral" as const,
            },
            {
                label: "Cancelled Bookings",
                value: cancelledCount,
                icon: Ban,
                tone: "red" as const,
            },
        ]
        : [
            {
                label: "Total Bookings",
                value: dashboard.totalBookings,
                icon: CalendarDays,
                tone: "orange" as const,
            },
            {
                label: "Pending Bookings",
                value: dashboard.pendingBookings,
                icon: Clock3,
                tone: "green" as const,
            },
            {
                label: "Approved Bookings",
                value: dashboard.approvedBookings,
                icon: CircleCheck,
                tone: "neutral" as const,
            },
            ...(isCustomer
                ? []
                : [
                    {
                        label: "Total Hotels",
                        value: dashboard.totalHotels,
                        icon: Building2,
                        tone: "orange" as const,
                    },
                    {
                        label: "Active Hotels",
                        value: dashboard.activeHotels,
                        icon: Building2,
                        tone: "green" as const,
                    },
                ]),
            ...(isAdmin
                ? [
                    {
                        label: "Total Users",
                        value: dashboard.totalUsers,
                        icon: Users,
                        tone: "neutral" as const,
                    },
                ]
                : []),
        ];

    const recentBookings = isCustomer
        ? [...customerBookings]
            .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
            .slice(0, 5)
        : dashboard.recentBookings;
    const favoriteIds = new Set(favoritesState.data.map((hotel) => hotel.id));
    const recommendedHotels = recommendationsState.data
        .filter((hotel) => !favoriteIds.has(hotel.id))
        .slice(0, 2);

    return (
        <div className="min-h-screen bg-[#fafafa]">
            <div className="mx-auto w-full max-w-[1350px] space-y-4 px-4 py-5 sm:px-6 lg:px-8">
                <DashboardHeader name={user?.name?.split(" ")[0] || "Alex"} />
                <DashboardStatistics statistics={statistics} />

                {isCustomer && (
                    <section className="space-y-2">
                        <div className="flex items-center justify-between gap-3">
                            <h2 className="text-[18px] font-bold tracking-[-0.2px] text-[#18181b]">
                                Next Upcoming Stay
                            </h2>
                            <Link
                                to={routes.myBookings}
                                className="text-[11px] font-semibold text-[#c84b09] hover:text-[#9f3b07]"
                            >
                                See all upcoming stays →
                            </Link>
                        </div>
                        {upcomingBooking ? (
                            <CustomerBookingHighlight booking={upcomingBooking} />
                        ) : (
                            <EmptyState
                                title="No upcoming stays"
                                message="Your next confirmed or submitted stay will appear here."
                                className="rounded-[12px] border border-[#e4e4e7] bg-white p-6 text-center"
                                messageClassName="mt-1 text-sm text-[#71717a]"
                            />
                        )}
                    </section>
                )}

                <RecentBookingsTable
                    bookings={recentBookings}
                    customerView={isCustomer}
                />

                {isCustomer && (
                    <CustomerHotelSections
                        recommendations={recommendedHotels}
                        recommendationsLoading={recommendationsState.loading}
                        recommendationsError={recommendationsState.error}
                        favorites={favoritesState.data}
                        favoritesLoading={favoritesState.loading}
                        favoritesError={favoritesState.error}
                    />
                )}
            </div>
        </div>
    );
}

function CustomerBookingHighlight({ booking }: { booking: Booking }) {
    const fetchHotel = useCallback(() => getHotelById(booking.hotelId), [booking.hotelId]);
    const hotelState = useAsyncData<Hotel | null>({
        fetchData: fetchHotel,
        fallbackError: "Failed to load hotel details.",
        initialData: null,
    });
    const nights = calculateNights(booking.checkIn, booking.checkOut);

    return (
        <article className="overflow-hidden rounded-[12px] border border-[#e4e4e7] bg-white">
            <div className="grid md:grid-cols-[minmax(240px,0.9fr)_minmax(0,1.4fr)]">
                <div className="relative min-h-[210px] overflow-hidden bg-[#f4f4f5]">
                    {hotelState.data?.primaryImageUrl ? (
                        <img
                            src={getAssetUrl(hotelState.data.primaryImageUrl)}
                            alt={hotelState.data.name}
                            className="absolute inset-0 h-full w-full object-cover"
                        />
                    ) : (
                        <div className="flex h-full min-h-[210px] items-center justify-center text-sm text-[#71717a]">
                            {hotelState.loading ? "Loading hotel image..." : "Hotel image unavailable"}
                        </div>
                    )}
                    <span className="absolute left-3 top-3">
                        <BookingStatusBadge status={booking.status} variant="dashboard" />
                    </span>
                </div>
                <div className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#783200]">
                                Booking · {booking.id}
                            </p>
                            <h3 className="mt-1 text-[20px] font-bold leading-7 text-[#18181b]">
                                {booking.hotelName}
                            </h3>
                            {hotelState.error ? (
                                <p className="mt-1 text-[11px] text-red-600" role="status">
                                    Hotel address unavailable.
                                </p>
                            ) : hotelState.data && (
                                <p className="mt-1 flex items-center gap-1 text-[11px] text-[#71717a]">
                                    <MapPin size={12} aria-hidden="true" />
                                    {hotelState.data.address || `${hotelState.data.city}, ${hotelState.data.country}`}
                                </p>
                            )}
                        </div>
                        <div className="text-right">
                            <p className="text-[18px] font-bold text-[#18181b]">
                                {formatCurrency(booking.totalPrice)}
                            </p>
                            <p className="text-[9px] text-[#71717a]">
                                Payment: {booking.paymentStatus}
                            </p>
                        </div>
                    </div>
                    <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#f4f4f5] pt-4 sm:grid-cols-4">
                        <HighlightDetail label="Check-in" value={formatBookingDate(booking.checkIn)} />
                        <HighlightDetail label="Check-out" value={formatBookingDate(booking.checkOut)} />
                        <HighlightDetail label="Duration & Guests" value={`${nights} Nights · ${booking.numberOfGuests} Adults`} />
                        <HighlightDetail label="Room Type" value={booking.roomTypeName} />
                    </div>
                    <div className="mt-5 flex flex-wrap gap-2">
                        <Link
                            to={bookingDetailsPath(booking.id)}
                            className="rounded-[8px] bg-[#c84b09] px-4 py-2 text-[11px] font-bold text-white hover:bg-[#9f3b07] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c84b09]"
                        >
                            View Booking
                        </Link>
                        <Link
                            to={hotelDetailsPath(booking.hotelId)}
                            className="rounded-[8px] border border-[#e4e4e7] px-4 py-2 text-[11px] font-bold text-[#18181b] hover:bg-[#fafafa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c84b09]"
                        >
                            View Hotel
                        </Link>
                    </div>
                </div>
            </div>
        </article>
    );
}

function HighlightDetail({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <p className="text-[9px] text-[#71717a]">{label}</p>
            <p className="mt-1 text-[11px] font-bold text-[#18181b]">{value}</p>
        </div>
    );
}

function CustomerHotelSections({
    recommendations,
    recommendationsLoading,
    recommendationsError,
    favorites,
    favoritesLoading,
    favoritesError,
}: {
    recommendations: Hotel[];
    recommendationsLoading: boolean;
    recommendationsError: string;
    favorites: Hotel[];
    favoritesLoading: boolean;
    favoritesError: string;
}) {
    return (
        <section className="grid gap-4 md:grid-cols-12">
            <div className="space-y-2 md:col-span-8">
                <div className="flex items-center justify-between gap-3">
                    <h2 className="text-[18px] font-bold tracking-[-0.2px] text-[#18181b]">
                        Recommended for You
                    </h2>
                    <Link
                        to={routes.hotels}
                        className="text-[11px] font-semibold text-[#c84b09] hover:text-[#9f3b07]"
                    >
                        Explore hotels →
                    </Link>
                </div>
                {recommendationsError ? (
                    <ErrorMessage message={recommendationsError} className="rounded-lg bg-white p-4 text-sm text-red-600" />
                ) : recommendationsLoading ? (
                    <p className="rounded-[12px] bg-white p-6 text-sm text-[#71717a]" role="status">
                        Loading recommended hotels...
                    </p>
                ) : recommendations.length === 0 ? (
                    <EmptyState
                        title="No recommendations yet"
                        message="Check back later for highly rated hotels."
                        className="rounded-[12px] border border-[#e4e4e7] bg-white p-6 text-center"
                        messageClassName="mt-1 text-sm text-[#71717a]"
                    />
                ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                        {recommendations.map((hotel) => (
                            <RecommendedHotelCard key={hotel.id} hotel={hotel} />
                        ))}
                    </div>
                )}
            </div>
            <aside className="space-y-2 md:col-span-4">
                <div className="flex items-center justify-between gap-3">
                    <h2 className="text-[18px] font-bold tracking-[-0.2px] text-[#18181b]">
                        Saved Stays
                    </h2>
                    <Link
                        to={routes.myFavorites}
                        className="text-[11px] font-semibold text-[#c84b09] hover:text-[#9f3b07]"
                    >
                        View all
                    </Link>
                </div>
                <div className="rounded-[12px] border border-[#e4e4e7] bg-white p-4">
                    {favoritesError ? (
                        <ErrorMessage message={favoritesError} className="text-sm text-red-600" />
                    ) : favoritesLoading ? (
                        <p className="text-sm text-[#71717a]" role="status">Loading saved stays...</p>
                    ) : favorites.length === 0 ? (
                        <EmptyState
                            title="No saved stays yet"
                            message="Save a hotel to find it here."
                            className="py-4 text-center"
                            messageClassName="mt-1 text-xs text-[#71717a]"
                        />
                    ) : (
                        <div className="divide-y divide-[#f4f4f5]">
                            {favorites.slice(0, 2).map((hotel) => (
                                <SavedStay key={hotel.id} hotel={hotel} />
                            ))}
                        </div>
                    )}
                    {favorites.length > 0 && (
                        <Link
                            to={routes.myFavorites}
                            className="mt-3 block rounded-[8px] bg-[#fff7ed] px-3 py-2 text-center text-[11px] font-semibold text-[#783200] hover:bg-[#ffedd5]"
                        >
                            View All Favorites ({favorites.length})
                        </Link>
                    )}
                </div>
            </aside>
        </section>
    );
}

function RecommendedHotelCard({ hotel }: { hotel: Hotel }) {
    const lowestPrice = useLowestRoomPrice(hotel.id, true);

    return (
        <article className="overflow-hidden rounded-[12px] border border-[#e4e4e7] bg-white">
            <Link to={hotelDetailsPath(hotel.id)} className="block">
                {hotel.primaryImageUrl ? (
                    <img
                        src={getAssetUrl(hotel.primaryImageUrl)}
                        alt={hotel.name}
                        loading="lazy"
                        className="h-28 w-full object-cover"
                    />
                ) : (
                    <div className="flex h-28 items-center justify-center bg-[#f4f4f5] text-xs text-[#71717a]">
                        No image available
                    </div>
                )}
            </Link>
            <div className="p-3">
                <div className="flex items-center justify-between gap-2">
                    <span className="rounded-[5px] bg-[#fff7ed] px-2 py-1 text-[10px] font-semibold text-[#783200]">
                        {hotel.starRating}★
                    </span>
                    {hotel.averageRating > 0 && (
                        <span className="rounded-[5px] bg-[#c84b09] px-2 py-1 text-[10px] font-semibold text-white">
                            {hotel.averageRating.toFixed(1)} · {hotel.reviewCount} reviews
                        </span>
                    )}
                </div>
                <Link to={hotelDetailsPath(hotel.id)} className="mt-1 block truncate text-[13px] font-bold text-[#18181b] hover:text-[#783200]">
                    {hotel.name}
                </Link>
                <p className="mt-0.5 truncate text-[10px] text-[#71717a]">
                    {hotel.city}, {hotel.country}
                </p>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#f4f4f5] pt-2">
                    <p className="text-[12px] font-bold text-[#18181b]">
                        {lowestPrice === null ? "Price unavailable" : (
                            <>{formatCurrency(lowestPrice)} <span className="font-normal text-[#71717a]">/ night</span></>
                        )}
                    </p>
                    <Link
                        to={hotelDetailsPath(hotel.id)}
                        className="rounded-[7px] bg-[#c84b09] px-3 py-1.5 text-[10px] font-bold text-white hover:bg-[#9f3b07] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c84b09]"
                    >
                        View Hotel
                    </Link>
                </div>
            </div>
        </article>
    );
}

function SavedStay({ hotel }: { hotel: Hotel }) {
    const lowestPrice = useLowestRoomPrice(hotel.id, true);

    return (
        <Link
            to={hotelDetailsPath(hotel.id)}
            className="flex items-center gap-3 py-2 first:pt-0 last:pb-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c84b09]"
        >
            {hotel.primaryImageUrl ? (
                <img
                    src={getAssetUrl(hotel.primaryImageUrl)}
                    alt=""
                    loading="lazy"
                    className="h-12 w-12 shrink-0 rounded-[8px] object-cover"
                />
            ) : (
                <span className="h-12 w-12 shrink-0 rounded-[8px] bg-[#f4f4f5]" aria-hidden="true" />
            )}
            <span className="min-w-0 flex-1">
                <span className="block truncate text-[11px] font-bold text-[#18181b]">{hotel.name}</span>
                <span className="block truncate text-[9px] text-[#71717a]">{hotel.city} · {hotel.averageRating.toFixed(1)}</span>
                <span className="mt-0.5 block text-[9px] font-medium text-[#783200]">
                    {lowestPrice === null ? "Price unavailable" : `From ${formatCurrency(lowestPrice)} / night`}
                </span>
            </span>
        </Link>
    );
}
