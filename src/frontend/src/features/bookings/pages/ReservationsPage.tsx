import { Link, Navigate } from "react-router";

import { useMyHotels } from "../../hotels/hooks/useMyHotels";
import EmptyState from "../../../shared/components/EmptyState";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import LoadingState from "../../../shared/components/LoadingState";
import {
    hotelBookingsPath,
    routes,
} from "../../../shared/routing/routes";

export default function ReservationsPage() {
    const { hotels, loading, error } = useMyHotels();

    if (loading) {
        return <LoadingState message="Loading reservations..." />;
    }

    if (error) {
        return (
            <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
                <ErrorMessage
                    message={error}
                    className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 p-4 text-sm text-red-600 dark:text-red-300"
                />
            </div>
        );
    }

    if (hotels.length === 0) {
        return (
            <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
                <EmptyState
                    title="No hotels available"
                    message="Add or register a hotel before managing reservations."
                    className="rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center"
                />
                <Link
                    to={routes.myHotels}
                    className="mx-auto mt-4 inline-flex h-9 items-center rounded-[8px] bg-brand-primary dark:text-brand-primary-foreground px-4 text-[11px] font-bold text-white hover:bg-brand-primary-dark"
                >
                    Manage hotels
                </Link>
            </div>
        );
    }

    return <Navigate to={hotelBookingsPath(hotels[0].id)} replace />;
}
