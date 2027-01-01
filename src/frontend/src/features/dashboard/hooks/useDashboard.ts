import { useCallback, useMemo } from "react";
import {
    Ban,
    Building2,
    CalendarDays,
    CircleCheck,
    Clock3,
    Users,
} from "lucide-react";

import { useAuth } from "../../auth";
import {
    getMyBookings,
    getStatusLabel as getBookingStatusLabel,
    type Booking,
} from "../../bookings";
import { toInputDate } from "../../bookings/utils/bookingUtils";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { getMyFavorites } from "../../hotels/api/hotelFavoriteService";
import { searchHotels } from "../../hotels/api/hotelService";
import type { Hotel } from "../../hotels/types/hotel";
import {
    getAdminDashboard,
    getCustomerDashboard,
    getManagerDashboard,
} from "../api/dashboardService";
import type { Dashboard, DashboardStatistic } from "../types/dashboard";

const UPCOMING_STATUSES = ["Submitted", "Approved"];

export function useDashboard() {
    const { user, isAdmin, isHotelManager, isCustomer } = useAuth();

    const fetchDashboard = useCallback(async (signal: AbortSignal) => {
        if (isAdmin) return getAdminDashboard(signal);
        if (isHotelManager) return getManagerDashboard(signal);
        if (isCustomer) return getCustomerDashboard(signal);
        throw new Error("Unauthorized dashboard access.");
    }, [isAdmin, isCustomer, isHotelManager]);

    const dashboardState = useAsyncData<Dashboard | null>({
        fetchData: fetchDashboard,
        fallbackError: "Failed to load dashboard.",
        initialData: null,
    });

    const customerBookingsState = useAsyncData<Booking[]>({
        fetchData: getMyBookings,
        fallbackError: "Failed to load your bookings.",
        initialData: [],
        enabled: isCustomer,
    });

    const favoritesState = useAsyncData<Hotel[]>({
        fetchData: getMyFavorites,
        fallbackError: "Failed to load favorites.",
        initialData: [],
        enabled: isCustomer,
    });

    const fetchRecommendations = useCallback(async (signal: AbortSignal) => {
        if (!isCustomer) return [];

        const result = await searchHotels(
            { page: 1, pageSize: 12, sortBy: "AverageRating", sortDescending: true },
            signal,
        );
        return result.items.filter((hotel) => hotel.averageRating > 0);
    }, [isCustomer]);

    const recommendationsState = useAsyncData<Hotel[]>({
        fetchData: fetchRecommendations,
        fallbackError: "Failed to load recommended hotels.",
        initialData: [],
        enabled: isCustomer,
    });

    const today = toInputDate(new Date());
    const currentYear = new Date().getFullYear();
    const customerBookings = customerBookingsState.data;
    const dashboard = dashboardState.data;

    const upcomingBookings = useMemo(
        () => customerBookings
            .filter((booking) =>
                UPCOMING_STATUSES.includes(getBookingStatusLabel(booking.status)) &&
                booking.checkIn.slice(0, 10) >= today,
            )
            .sort((first, second) => first.checkIn.localeCompare(second.checkIn)),
        [customerBookings, today],
    );
    const upcomingBooking = upcomingBookings[0] ?? null;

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

    const statistics = useMemo<DashboardStatistic[]>(() => {
        if (!dashboard) return [];

        if (isCustomer) {
            const completedCount = customerBookings.filter(
                (booking) => getBookingStatusLabel(booking.status) === "Completed",
            ).length;
            const cancelledCount = customerBookings.filter(
                (booking) => getBookingStatusLabel(booking.status) === "Cancelled",
            ).length;
            const bookingsThisYear = customerBookings.filter(
                (booking) => new Date(booking.createdAt).getFullYear() === currentYear,
            ).length;

            return [
                {
                    label: "Total Bookings",
                    value: customerBookings.length,
                    icon: CalendarDays,
                    tone: "orange",
                    hint: bookingsThisYear > 0 ? `+${bookingsThisYear} this year` : undefined,
                },
                {
                    label: "Upcoming Stays",
                    value: upcomingBookings.length,
                    icon: Clock3,
                    tone: "green",
                    hint: daysUntilNextStay === null ? undefined : `Next in ${daysUntilNextStay}d`,
                },
                {
                    label: "Completed Stays",
                    value: completedCount,
                    icon: CircleCheck,
                    tone: "neutral",
                },
                {
                    label: "Cancelled Bookings",
                    value: cancelledCount,
                    icon: Ban,
                    tone: "red",
                },
            ];
        }

        return [
            {
                label: "Total Bookings",
                value: dashboard.totalBookings,
                icon: CalendarDays,
                tone: "orange",
            },
            {
                label: "Pending Bookings",
                value: dashboard.pendingBookings,
                icon: Clock3,
                tone: "green",
            },
            {
                label: "Approved Bookings",
                value: dashboard.approvedBookings,
                icon: CircleCheck,
                tone: "neutral",
            },
            ...(!isCustomer
                ? [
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
                ]
                : []),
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
    }, [
        currentYear,
        customerBookings,
        dashboard,
        daysUntilNextStay,
        isAdmin,
        isCustomer,
        upcomingBookings.length,
    ]);

    const recentBookings = useMemo(
        () => isCustomer
            ? [...customerBookings]
                .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
                .slice(0, 5)
            : dashboard?.recentBookings ?? [],
        [customerBookings, dashboard?.recentBookings, isCustomer],
    );

    const favoriteIds = useMemo(
        () => new Set(favoritesState.data.map((hotel) => hotel.id)),
        [favoritesState.data],
    );
    const recommendedHotels = useMemo(
        () => recommendationsState.data
            .filter((hotel) => !favoriteIds.has(hotel.id))
            .slice(0, 2),
        [favoriteIds, recommendationsState.data],
    );

    return {
        user,
        isHotelManager,
        isCustomer,
        dashboard,
        upcomingBooking,
        statistics,
        recentBookings,
        recommendedHotels,
        favorites: favoritesState.data,
        loading: dashboardState.loading || (isCustomer && customerBookingsState.loading),
        error: dashboardState.error || customerBookingsState.error,
        recommendationsLoading: recommendationsState.loading,
        recommendationsError: recommendationsState.error,
        favoritesLoading: favoritesState.loading,
        favoritesError: favoritesState.error,
    };
}
