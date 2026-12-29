import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";

import { useMyHotels } from "../hooks/useMyHotels";

import MyHotelCard from "../components/MyHotelCard";
import HotelImagesManager from "../components/HotelImagesManager";
import HotelEditPage from "./HotelEditPage";

import EmptyState from "../../../shared/components/EmptyState";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import LoadingState from "../../../shared/components/LoadingState";
import SuccessMessage from "../../../shared/components/SuccessMessage";
import ConfirmDialog from "../../../shared/components/ConfirmDialog";


import type { Hotel, UpdateHotelRequest } from "../types/hotel";
import PropertyManagementHeader from "../components/PropertyManagementHeader";
import { useAuth } from "../../auth";
import { getManagerDashboard } from "../../dashboard/api/dashboardService";
import type { Dashboard } from "../../dashboard/types/dashboard";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { getMyHotelRegistrations } from "../api/hotelRegistrationService";
import type { HotelRegistration } from "../types/hotelRegistration";
import { routes } from "../../../shared/routing/routes";

type PropertyStatusFilter = "all" | "active" | "inactive";
type PropertySort = "name" | "name-desc" | "rating";

export default function MyHotelsPage() {
    const { isHotelManager } = useAuth();
    const locationState = useLocation();
    const navigate = useNavigate();
    const {
        hotels,
        loading,
        saving,
        error,
        success,
        setError,
        setSuccess,
        updateHotelDetails,
        toggleHotelStatus,
    } = useMyHotels();
    const fetchManagerDashboard = useCallback(
        (signal: AbortSignal) =>
            isHotelManager
                ? getManagerDashboard(signal)
                : Promise.resolve(null),
        [isHotelManager],
    );
    const managerDashboardState = useAsyncData<Dashboard | null>({
        fetchData: fetchManagerDashboard,
        fallbackError: "Failed to load property analytics.",
        initialData: null,
        enabled: isHotelManager,
    });
    const fetchRegistrations = useCallback(
        (signal: AbortSignal) =>
            isHotelManager
                ? getMyHotelRegistrations(signal)
                : Promise.resolve([]),
        [isHotelManager],
    );
    const registrationsState = useAsyncData<HotelRegistration[]>({
        fetchData: fetchRegistrations,
        fallbackError: "Failed to load your hotel registrations.",
        initialData: [],
        enabled: isHotelManager,
    });

    const [selectedHotel, setSelectedHotel] = useState<Hotel | null>(null);
    const [imageHotel, setImageHotel] = useState<Hotel | null>(null);
    const [statusHotel, setStatusHotel] = useState<Hotel | null>(null);
    const [search, setSearch] = useState("");
    const [location, setLocation] = useState("");
    const [statusFilter, setStatusFilter] = useState<PropertyStatusFilter>("all");
    const [sortBy, setSortBy] = useState<PropertySort>("name");

    const imagesSectionRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const state = locationState.state;
        if (
            typeof state === "object" &&
            state !== null &&
            "success" in state &&
            typeof state.success === "string"
        ) {
            setSuccess(state.success);
            navigate(locationState.pathname, { replace: true, state: null });
        }
    }, [locationState.pathname, locationState.state, navigate, setSuccess]);

    async function handleSave(
        hotelId: string,
        form: UpdateHotelRequest
    ): Promise<void> {
        await updateHotelDetails(hotelId, form);
        setSelectedHotel(null);
    }

    function handleEdit(hotel: Hotel) {
        setError("");
        setSuccess("");
        setSelectedHotel(hotel);
    }

    function handleManageImages(hotel: Hotel) {
        setError("");
        setSuccess("");
        setImageHotel(hotel);

        setTimeout(() => {
            imagesSectionRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "start",
            });
        }, 100);
    }

    const locations = [...new Set(
        hotels.map((hotel) => `${hotel.city}, ${hotel.country}`),
    )].sort((first, second) => first.localeCompare(second));
    const normalizedSearch = search.trim().toLocaleLowerCase();
    const visibleHotels = hotels
        .filter((hotel) => {
            const matchesSearch = !normalizedSearch ||
                [
                    hotel.name,
                    hotel.city,
                    hotel.country,
                    hotel.address,
                ].some((value) =>
                    value.toLocaleLowerCase().includes(normalizedSearch),
                );
            const matchesLocation =
                !location || `${hotel.city}, ${hotel.country}` === location;
            const matchesStatus =
                statusFilter === "all" ||
                (statusFilter === "active" ? hotel.isActive : !hotel.isActive);

            return matchesSearch && matchesLocation && matchesStatus;
        })
        .sort((first, second) => {
            if (sortBy === "rating") {
                return second.averageRating - first.averageRating ||
                    first.name.localeCompare(second.name);
            }
            return sortBy === "name-desc"
                ? second.name.localeCompare(first.name)
                : first.name.localeCompare(second.name);
        });
    const propertyMetrics = managerDashboardState.data?.managerAnalytics
        ?.propertyMetrics ?? [];
    const propertyMetricsByHotelId = new Map(
        propertyMetrics.map((metrics) => [metrics.hotelId, metrics]),
    );
    const analyticsError = managerDashboardState.error ||
        (isHotelManager &&
            !managerDashboardState.loading &&
            managerDashboardState.data !== null &&
            !managerDashboardState.data.managerAnalytics
            ? "Property performance analytics are unavailable."
            : "");
    const hasFilters =
        search.length > 0 ||
        location.length > 0 ||
        statusFilter !== "all" ||
        sortBy !== "name";

    function clearFilters() {
        setSearch("");
        setLocation("");
        setStatusFilter("all");
        setSortBy("name");
    }

    if (loading) {
        return <LoadingState message="Loading your hotels..." />;
    }

    if (selectedHotel) {
        return (
            <HotelEditPage
                hotel={selectedHotel}
                saving={saving}
                error={error}
                success={success}
                onCancel={() => setSelectedHotel(null)}
                onSave={handleSave}
            />
        );
    }

    return (
        <div className="page-container">
            <PropertyManagementHeader
                title="My Hotels"
                description="Review property performance and manage your hotel profiles."
                action={
                    <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-muted-foreground">
                            All Properties
                            <span className="rounded-full bg-brand-subtle px-2 py-0.5 text-brand-accent-text">
                                {hotels.length}
                            </span>
                        </span>
                        {isHotelManager && (
                            <Link
                                to={routes.newHotel}
                                className="inline-flex min-h-10 items-center rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-4 text-xs font-semibold text-white hover:bg-brand-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                            >
                                Add New Hotel
                            </Link>
                        )}
                    </div>
                }
            />

            {error && (
                <div className="mb-4">
                    <ErrorMessage message={error} />
                </div>
            )}

            {success && (
                <SuccessMessage
                    message={success}
                    className="mb-4 rounded-lg bg-green-50 dark:bg-green-950 px-4 py-3 text-sm text-green-700 dark:text-green-200"
                />
            )}

            {analyticsError && (
                <div className="mb-4">
                    <ErrorMessage
                        message={analyticsError}
                        className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 px-4 py-3 text-sm text-red-600 dark:text-red-300"
                    />
                </div>
            )}

            {isHotelManager && registrationsState.error && (
                <div className="mb-4">
                    <ErrorMessage
                        message={registrationsState.error}
                        className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 px-4 py-3 text-sm text-red-600 dark:text-red-300"
                    />
                </div>
            )}

            {isHotelManager &&
                registrationsState.data.some((registration) =>
                    registration.status !== "Approved",
                ) && (
                <section
                    aria-labelledby="hotel-registrations-title"
                    className="mb-6 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                >
                    <h2
                        id="hotel-registrations-title"
                        className="mb-3 text-sm font-semibold text-foreground"
                    >
                        Hotel Registrations
                    </h2>
                    <ul className="space-y-2">
                        {registrationsState.data
                            .filter((registration) =>
                                registration.status !== "Approved",
                            )
                            .map((registration) => (
                                <li
                                    key={registration.id}
                                    className="flex flex-col gap-3 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold text-foreground">
                                            {registration.data.name || "Untitled hotel"}
                                        </p>
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            {registration.status === "PendingReview"
                                                ? "Awaiting administrator review"
                                                : registration.status === "Rejected"
                                                    ? registration.adminNotes || "Changes requested"
                                                    : "Draft — not submitted"}
                                        </p>
                                    </div>
                                    {(registration.status === "Draft" ||
                                        registration.status === "Rejected") && (
                                        <Link
                                            to={`${routes.newHotel}?draftId=${encodeURIComponent(registration.id)}`}
                                            className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-lg border border-border px-3 text-xs font-semibold text-brand-accent-text hover:bg-brand-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                                        >
                                            Continue Registration
                                        </Link>
                                    )}
                                </li>
                            ))}
                    </ul>
                </section>
            )}

            {hotels.length === 0 ? (
                <EmptyState
                    message={isHotelManager && registrationsState.data.length > 0
                        ? "No approved hotel profiles yet."
                        : "You don't manage any hotels yet."}
                    className="rounded-xl border border-border bg-card p-10 text-center shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                    messageClassName="text-muted-foreground"
                />
            ) : (
                <>
                    <section
                        aria-label="Filter hotels"
                        className="mb-4 grid gap-2 rounded-xl border border-border bg-card p-3 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1.4fr)_minmax(160px,0.8fr)_minmax(150px,0.7fr)_minmax(170px,0.8fr)]"
                    >
                        <label className="sr-only" htmlFor="hotel-search">
                            Search hotels
                        </label>
                        <input
                            id="hotel-search"
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search by hotel name..."
                            className="h-10 min-w-0 rounded-lg border border-border bg-card px-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-ring"
                        />
                        <label className="sr-only" htmlFor="hotel-location">
                            Filter by location
                        </label>
                        <select
                            id="hotel-location"
                            value={location}
                            onChange={(event) => setLocation(event.target.value)}
                            className="h-10 min-w-0 rounded-lg border border-border bg-card px-3 text-xs text-foreground focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-ring"
                        >
                            <option value="">All Locations</option>
                            {locations.map((item) => (
                                <option key={item} value={item}>{item}</option>
                            ))}
                        </select>
                        <label className="sr-only" htmlFor="hotel-status">
                            Filter by status
                        </label>
                        <select
                            id="hotel-status"
                            value={statusFilter}
                            onChange={(event) => {
                                const value = event.target.value;
                                if (value === "all" || value === "active" || value === "inactive") {
                                    setStatusFilter(value);
                                }
                            }}
                            className="h-10 min-w-0 rounded-lg border border-border bg-card px-3 text-xs text-foreground focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-ring"
                        >
                            <option value="all">All Statuses</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>
                        <label className="sr-only" htmlFor="hotel-sort">
                            Sort properties
                        </label>
                        <select
                            id="hotel-sort"
                            value={sortBy}
                            onChange={(event) => {
                                const value = event.target.value;
                                if (value === "name" || value === "name-desc" || value === "rating") {
                                    setSortBy(value);
                                }
                            }}
                            className="h-10 min-w-0 rounded-lg border border-border bg-card px-3 text-xs text-foreground focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-ring"
                        >
                            <option value="name">Sort: Name (A–Z)</option>
                            <option value="name-desc">Sort: Name (Z–A)</option>
                            <option value="rating">Sort: Highest Rated</option>
                        </select>
                    </section>

                    <p className="mb-3 text-xs text-muted-foreground" role="status" aria-live="polite">
                        Showing {visibleHotels.length} of {hotels.length} properties
                    </p>

                    {visibleHotels.length === 0 ? (
                        <div className="rounded-xl border border-border bg-card p-8 text-center">
                            <EmptyState
                                title="No properties match those filters"
                                message="Try a different search or clear the selected filters."
                                className="p-2"
                                messageClassName="mt-1 text-sm text-muted-foreground"
                            />
                            {hasFilters && (
                                <button
                                    type="button"
                                    onClick={clearFilters}
                                    className="mt-3 rounded-lg px-3 py-2 text-xs font-semibold text-brand-accent-text hover:bg-brand-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                                >
                                    Clear filters
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {visibleHotels.map((hotel) => (
                                <MyHotelCard
                                    key={hotel.id}
                                    hotel={hotel}
                                    showPortfolioMetrics={isHotelManager}
                                    metrics={propertyMetricsByHotelId.get(hotel.id)}
                                    metricsLoading={isHotelManager && managerDashboardState.loading}
                                    onEdit={handleEdit}
                                    onToggleStatus={setStatusHotel}
                                    onManageImages={handleManageImages}
                                />
                            ))}
                        </div>
                    )}
                </>
            )}

            {imageHotel && (
                <div ref={imagesSectionRef}
                    className="mt-10 scroll-mt-8">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-2xl font-bold text-foreground">
                            Images — {imageHotel.name}
                        </h2>

                        <button
                            type="button"
                            onClick={() => setImageHotel(null)}
                            className="rounded-lg border border-input px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted"
                        >
                            Close
                        </button>
                    </div>

                    <HotelImagesManager
                        hotelId={imageHotel.id}
                        hotelName={imageHotel.name}
                        primaryImageId={imageHotel.primaryImageId}
                    />
                </div>
            )}

            <ConfirmDialog
                open={statusHotel !== null}
                title={statusHotel?.isActive ? "Deactivate this hotel?" : "Activate this hotel?"}
                description={statusHotel?.isActive
                    ? "The hotel will be unavailable for new reservations."
                    : "The hotel will become available for management and reservations."}
                confirmLabel={statusHotel?.isActive ? "Deactivate" : "Activate"}
                tone={statusHotel?.isActive ? "danger" : "primary"}
                onCancel={() => setStatusHotel(null)}
                onConfirm={() => {
                    if (!statusHotel) return;
                    const hotel = statusHotel;
                    setStatusHotel(null);
                    void toggleHotelStatus(hotel);
                }}
            />
        </div>
    );
}
