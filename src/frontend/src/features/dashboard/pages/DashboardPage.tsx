
import { useCallback } from "react";
import { useAuth } from "../../auth";

import {
    getAdminDashboard,
    getManagerDashboard,
    getCustomerDashboard,
} from "../api/dashboardService";

import type { Dashboard } from "../types/dashboard";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import { Building2, CalendarDays, CircleCheck, Clock3, MapPin, Users } from "lucide-react";
import DashboardHeader from "../components/DashboardHeader";
import DashboardStatistics from "../components/DashboardStatistics";
import RecentBookingsTable from "../components/RecentBookingsTable";
import LoadingState from "../../../shared/components/LoadingState";
import { getMyFavorites } from "../../hotels/api/hotelFavoriteService";
import type { Hotel } from "../../hotels/types/hotel";
import { Link } from "react-router";
import { bookingDetailsPath, hotelDetailsPath, routes } from "../../../shared/routing/routes";
import { formatBookingDate } from "../../bookings";
import { formatCurrency } from "../../../shared/lib/formatCurrency";
import type { Booking } from "../../bookings";
import { getAssetUrl } from "../../../shared/api/client";

export default function DashboardPage() {
    const { user, isAdmin, isHotelManager, isCustomer } = useAuth();

    const fetchDashboard = useCallback(async () => {
        try {
            if (isAdmin) {
                return await getAdminDashboard();
            }
            if (isHotelManager) {
                return await getManagerDashboard();
            }
            if (isCustomer) {
                return await getCustomerDashboard();
            }

            throw new Error("Unauthorized dashboard access.");
        } catch {
            throw new Error("Failed to load dashboard.");
        }
    }, [isAdmin, isCustomer, isHotelManager]);

    const {
        data: dashboard,
        loading,
        error,
    } = useAsyncData<Dashboard | null>({
        fetchData: fetchDashboard,
        fallbackError: "Failed to load dashboard.",
        initialData: null,
    });

    const fetchFavorites = useCallback(async () => {
        if (!isCustomer) return [] as Hotel[];
        return getMyFavorites();
    }, [isCustomer]);

    const favoritesState = useAsyncData({
        fetchData: fetchFavorites,
        fallbackError: "Failed to load favorites.",
        initialData: [] as Hotel[],
    });

    if (loading) {
        return <LoadingState message="Loading dashboard..." />;
    }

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

    function CustomerBookingHighlight({ booking }: { booking: Booking }) {
        const nights = Math.max(
            1,
            Math.round(
                (new Date(booking.checkOut).getTime() - new Date(booking.checkIn).getTime()) /
                    86400000,
            ),
        );

        return (
            <section className="overflow-hidden rounded-[12px] border border-[#e4e4e7] bg-white">
                <div className="grid md:grid-cols-[minmax(240px,0.9fr)_minmax(0,1.4fr)]">
                    <div className="relative min-h-[210px] overflow-hidden">
                        <img
                            src="/images/hotel-exterior.png"
                            alt={booking.hotelName}
                            className="absolute inset-0 h-full w-full object-cover"
                        />
                        <span className="absolute left-3 top-3 rounded-full bg-[#eefbf2] px-3 py-1 text-[10px] font-bold text-[#166534]">
                            {String(booking.status)}
                        </span>
                    </div>
                    <div className="p-5">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#71717a]">
                                    {booking.roomNumber ? `Room · ${booking.roomNumber}` : "Upcoming stay"}
                                </p>
                                <h2 className="mt-1 text-[20px] font-bold leading-7 text-[#18181b]">
                                    {booking.hotelName}
                                </h2>
                                <p className="mt-1 flex items-center gap-1 text-[11px] text-[#71717a]">
                                    <MapPin size={12} /> Rezerv selected hotel
                                </p>
                            </div>
                            <div className="text-right">
                                <p className="text-[18px] font-bold text-[#18181b]">{formatCurrency(booking.totalPrice)}</p>
                                <p className="text-[9px] text-[#71717a]">Paid in full · Taxes included</p>
                            </div>
                        </div>
                        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#f4f4f5] pt-4 sm:grid-cols-4">
                            <HighlightDetail label="Check-in" value={formatBookingDate(booking.checkIn)} />
                            <HighlightDetail label="Check-out" value={formatBookingDate(booking.checkOut)} />
                            <HighlightDetail label="Duration" value={`${nights} Nights · ${booking.numberOfGuests} Adults`} />
                            <HighlightDetail label="Room Type" value={booking.roomTypeName || "Reserved Room"} />
                        </div>
                        <div className="mt-5 flex flex-wrap gap-2">
                            <Link to={bookingDetailsPath(booking.id)} className="rounded-[8px] bg-[#c84b09] px-4 py-2 text-[11px] font-bold text-white hover:bg-[#9f3b07]">
                                View Booking
                            </Link>
                            <Link to={hotelDetailsPath(booking.hotelId)} className="rounded-[8px] border border-[#e4e4e7] px-4 py-2 text-[11px] font-bold text-[#18181b] hover:bg-[#fafafa]">
                                View Hotel
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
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

    function CustomerFavorites({ favorites }: { favorites: Hotel[] }) {
        const visibleFavorites = favorites.slice(0, 4);

        return (
            <section className="grid gap-4 md:grid-cols-12">
                <div className="grid gap-4 sm:grid-cols-2 md:col-span-8">
                    {visibleFavorites.slice(0, 2).map((hotel, index) => (
                        <article key={hotel.id} className="overflow-hidden rounded-[12px] border border-[#e4e4e7] bg-white">
                            <img
                                src={hotel.primaryImageUrl ? getAssetUrl(hotel.primaryImageUrl) : index === 0 ? "/images/hotel-pool.png" : "/images/explore-casa.png"}
                                alt={hotel.name}
                                className="h-36 w-full object-cover"
                            />
                            <div className="p-4">
                                <h3 className="text-[15px] font-bold text-[#18181b]">{hotel.name}</h3>
                                <p className="mt-1 flex items-center gap-1 text-[10px] text-[#71717a]">
                                    <MapPin size={11} /> {hotel.city}, {hotel.country}
                                </p>
                                <Link to={hotelDetailsPath(hotel.id)} className="mt-3 inline-flex rounded-[8px] bg-[#c84b09] px-3 py-2 text-[10px] font-bold text-white">
                                    View Hotel
                                </Link>
                            </div>
                        </article>
                    ))}
                </div>
                <aside className="rounded-[12px] border border-[#e4e4e7] bg-white p-4 md:col-span-4">
                    <h2 className="sr-only">Favorite hotels</h2>
                    <div className="space-y-3">
                        {visibleFavorites.slice(2).map((hotel) => (
                            <Link key={hotel.id} to={hotelDetailsPath(hotel.id)} className="flex items-center gap-3 rounded-[8px]">
                                <img
                                    src={hotel.primaryImageUrl ? getAssetUrl(hotel.primaryImageUrl) : "/images/hotel-garden-room.png"}
                                    alt=""
                                    className="h-12 w-12 rounded-[8px] object-cover"
                                />
                                <div className="min-w-0">
                                    <p className="truncate text-[11px] font-bold text-[#18181b]">{hotel.name}</p>
                                    <p className="mt-0.5 text-[9px] text-[#71717a]">{hotel.city}, {hotel.country}</p>
                                </div>
                            </Link>
                        ))}
                    </div>
                    {favorites.length > 0 && (
                        <Link to={routes.myFavorites} className="mt-4 block text-center text-[11px] font-bold text-[#783200]">
                            View All Favorites ({favorites.length})
                        </Link>
                    )}
                </aside>
            </section>
        );
    }

    const canceledCount = dashboard.recentBookings.filter((booking) =>
        String(booking.status).toLowerCase() === "cancelled"
    ).length;

    const statistics = isCustomer ? [
        {
            label: "Total Bookings",
            value: dashboard.totalBookings,
            icon: CalendarDays,
        },
        {
            label: "Upcoming Stays",
            value: dashboard.pendingBookings + dashboard.approvedBookings,
            icon: Clock3,
        },
        {
            label: "Completed Stays",
            value: 0,
            icon: CircleCheck,
        },
        {
            label: "Cancelled Bookings",
            value: canceledCount,
            icon: Building2,
        },
    ] : [
        {
            label: "Total Bookings",
            value: dashboard.totalBookings,
            icon: CalendarDays,
        },
        {
            label: "Pending Bookings",
            value: dashboard.pendingBookings,
            icon: Clock3,
        },
        {
            label: "Approved Bookings",
            value: dashboard.approvedBookings,
            icon: CircleCheck,
        },
        ...(isCustomer ? [] : [
            {
                label: "Total Hotels",
                value: dashboard.totalHotels,
                icon: Building2,
            },
            {
                label: "Active Hotels",
                value: dashboard.activeHotels,
                icon: Building2,
            },
        ]),
        ...(isAdmin ? [
            {
                label: "Total Users",
                value: dashboard.totalUsers,
                icon: Users,
            },
        ] : []),
    ];

    return (
        <div className="min-h-screen bg-[#1d2937]">
            <div className="mx-auto w-full max-w-[1350px] space-y-5 px-4 py-5 sm:px-6 lg:px-8">
                <DashboardHeader name={user?.name?.split(" ")[0] || "Alex"} />
                <DashboardStatistics statistics={statistics} />
                {isCustomer && dashboard.recentBookings[0] && (
                    <CustomerBookingHighlight booking={dashboard.recentBookings[0]} />
                )}
                <RecentBookingsTable bookings={dashboard.recentBookings} />
                {isCustomer && (
                    <CustomerFavorites favorites={favoritesState.data} />
                )}
            </div>
        </div>
    );
}
