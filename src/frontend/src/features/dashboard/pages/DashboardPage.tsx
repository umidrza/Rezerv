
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
import { Building2, CalendarDays, CircleCheck, Clock3, Users } from "lucide-react";
import DashboardHeader from "../components/DashboardHeader";
import DashboardStatistics from "../components/DashboardStatistics";
import RecentBookingsTable from "../components/RecentBookingsTable";
import LoadingState from "../../../shared/components/LoadingState";

export default function DashboardPage() {
    const { isAdmin, isHotelManager, isCustomer } = useAuth();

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

    const statistics = [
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
        <div className="min-h-screen bg-[#fafafa]">
            <div className="page-container space-y-8">
                <DashboardHeader />
                <DashboardStatistics statistics={statistics} />
                <RecentBookingsTable bookings={dashboard.recentBookings} />
            </div>
        </div>
    );
}
