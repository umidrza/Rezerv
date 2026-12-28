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
                    className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600"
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
                    className="rounded-xl border border-dashed border-[#e4e4e7] bg-white px-6 py-12 text-center"
                />
                <Link
                    to={routes.myHotels}
                    className="mx-auto mt-4 inline-flex h-9 items-center rounded-[8px] bg-[#c84b09] px-4 text-[11px] font-bold text-white hover:bg-[#9f3b07]"
                >
                    Manage hotels
                </Link>
            </div>
        );
    }

    return <Navigate to={hotelBookingsPath(hotels[0].id)} replace />;
}
