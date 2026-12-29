import { useCallback, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Search } from "lucide-react";

import { useRoomManagement } from "../hooks/useRoomManagement";
import { useRoomTypes } from "../hooks/useRoomTypes";
import { getHotelById, getRoomTypeById } from "../api/hotelService";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { formatCurrency } from "../../../shared/lib/formatCurrency";
import LoadingState from "../../../shared/components/LoadingState";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import SuccessMessage from "../../../shared/components/SuccessMessage";
import EmptyState from "../../../shared/components/EmptyState";
import {
    addRoomPath,
    editRoomPath,
    roomManagementPath,
    routes,
} from "../../../shared/routing/routes";
import type { Hotel } from "../types/hotel";
import type { RoomType } from "../types/roomType";

type RoomStatusFilter = "All" | "Ready" | "Maintenance";

export default function RoomManagementPage() {
    const { roomTypeId } = useParams();
    const navigate = useNavigate();
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState<RoomStatusFilter>("All");
    const [selectedTypeId, setSelectedTypeId] = useState<string | null>(null);

    const fetchContext = useCallback(async () => {
        if (!roomTypeId) throw new Error("Room type ID is missing.");
        const roomType = await getRoomTypeById(roomTypeId);
        const hotel = await getHotelById(roomType.hotelId);
        return { roomType, hotel };
    }, [roomTypeId]);

    const contextState = useAsyncData<{
        roomType: RoomType;
        hotel: Hotel;
    } | null>({
        fetchData: fetchContext,
        fallbackError: "Failed to load room context.",
        initialData: null,
    });

    const hotelId = contextState.data?.hotel.id ?? "";
    const roomTypesState = useRoomTypes(hotelId);
    const roomTypes = roomTypesState.roomTypes;

    const {
        rooms,
        loading,
        error,
        success,
    } = useRoomManagement(roomTypeId ?? "");
    const activeTypeId = selectedTypeId ?? roomTypeId ?? "";
    const visibleRoomTypes = roomTypes.length > 0
        ? roomTypes
        : contextState.data?.roomType
            ? [contextState.data.roomType]
            : [];
    const activeRoomType = visibleRoomTypes.find(
        (roomType) => roomType.id === activeTypeId,
    ) ?? contextState.data?.roomType;

    const filteredRooms = useMemo(() => {
        const normalizedSearch = searchTerm.trim().toLowerCase();
        return rooms.filter((room) => {
            if (statusFilter === "Ready" && !room.isActive) return false;
            if (statusFilter === "Maintenance" && room.isActive) return false;
            return !normalizedSearch ||
                room.roomNumber.toLowerCase().includes(normalizedSearch);
        });
    }, [rooms, searchTerm, statusFilter]);

    const readyCount = rooms.filter((room) => room.isActive).length;
    const maintenanceCount = rooms.filter((room) => !room.isActive).length;
    if (!roomTypeId) {
        return (
            <ErrorMessage message="Room type ID is missing." />
        );
    }

    if (loading || contextState.loading) {
        return <LoadingState message="Loading rooms..." />;
    }

    if (contextState.error || !contextState.data) {
        return (
            <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
                <ErrorMessage message={contextState.error || "Room context unavailable."} />
            </div>
        );
    }
    const contextData = contextState.data;

    return (
        <div className="min-h-[calc(100vh-64px)] bg-background">
            <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
                <header className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-[26px] font-bold leading-8 tracking-[-0.5px] text-foreground sm:text-[30px]">
                            Room Management
                        </h1>
                        <p className="mt-1 max-w-xl text-[11px] leading-5 text-muted-foreground">
                            Live directory of physical rooms and room type assignments at{" "}
                            {contextData.hotel.name}.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Link
                            to={routes.roomTypes}
                            className="inline-flex h-9 items-center rounded-[8px] border border-border bg-card px-3 text-[10px] font-bold text-muted-foreground hover:bg-background"
                        >
                            Manage Room Types
                        </Link>
                        <Link
                            to={addRoomPath(roomTypeId)}
                            className="inline-flex h-9 items-center rounded-[8px] bg-brand-primary dark:text-brand-primary-foreground px-3 text-[10px] font-bold text-white hover:bg-brand-primary-dark"
                        >
                            + Add Room
                        </Link>
                    </div>
                </header>

                {error && (
                    <div className="mt-4">
                        <ErrorMessage message={error} />
                    </div>
                )}

                {success && (
                    <SuccessMessage
                        message={success}
                        className="mt-4 rounded-lg border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950 px-4 py-3 text-sm text-green-700 dark:text-green-200"
                    />
                )}

                <section
                    aria-label="Room overview"
                    className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4"
                >
                    {[
                        ["Total Rooms", rooms.length, "Across all room types"],
                        ["Ready", readyCount, "Available for booking"],
                        ["Occupied", 0, "No occupancy data loaded"],
                        ["Maintenance", maintenanceCount, "Inactive room units"],
                    ].map(([label, value, hint]) => (
                        <article
                            key={String(label)}
                            className="min-h-[96px] rounded-[12px] border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                        >
                            <p className="text-[9px] font-bold uppercase tracking-[0.04em] text-muted-foreground">
                                {label}
                            </p>
                            <p className={`mt-2 text-[24px] font-bold leading-7 ${
                                label === "Ready"
                                    ? "text-green-800 dark:text-green-200"
                                    : label === "Maintenance"
                                        ? "text-red-700 dark:text-red-200"
                                        : "text-foreground"
                            }`}>
                                {value}
                            </p>
                            <p className="mt-1 text-[9px] text-muted-foreground">{hint}</p>
                        </article>
                    ))}
                </section>

                <section className="mt-4">
                    <div className="flex flex-wrap items-center gap-2 rounded-t-[12px] border border-border bg-card px-3 py-3">
                        <label className="relative flex-1 min-w-[180px] sm:max-w-[300px]">
                            <span className="sr-only">Search rooms</span>
                            <Search
                                size={14}
                                aria-hidden="true"
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                            />
                            <input
                                type="search"
                                value={searchTerm}
                                onChange={(event) => setSearchTerm(event.target.value)}
                                placeholder="Search room #..."
                                className="h-9 w-full rounded-[8px] border border-border bg-background pl-9 pr-3 text-[11px] text-foreground outline-none placeholder:text-muted-foreground focus:border-brand-primary"
                            />
                        </label>
                        {visibleRoomTypes.length > 0 && (
                            <select
                                value={activeTypeId}
                                onChange={(event) => {
                                    const nextTypeId = event.target.value;
                                    setSelectedTypeId(nextTypeId);
                                    navigate(roomManagementPath(nextTypeId));
                                }}
                                aria-label="Room type"
                                className="h-9 rounded-[8px] border border-border bg-card px-3 text-[10px] text-muted-foreground outline-none focus:border-brand-primary"
                            >
                                {visibleRoomTypes.map((roomType) => (
                                    <option key={roomType.id} value={roomType.id}>
                                        {roomType.name}
                                    </option>
                                ))}
                            </select>
                        )}
                        {(["All", "Ready", "Maintenance"] as RoomStatusFilter[]).map((filter) => (
                            <button
                                key={filter}
                                type="button"
                                aria-pressed={statusFilter === filter}
                                onClick={() => setStatusFilter(filter)}
                                className={`h-8 rounded-[8px] px-3 text-[10px] font-bold ${
                                    statusFilter === filter
                                        ? filter === "All"
                                            ? "bg-brand-primary dark:text-brand-primary-foreground text-white"
                                            : "bg-brand-subtle text-brand-accent-text"
                                        : "text-muted-foreground hover:bg-background"
                                }`}
                            >
                                {filter}
                            </button>
                        ))}
                    </div>

                    {rooms.length === 0 ? (
                        <EmptyState
                            title="No rooms found"
                            message="No physical rooms have been added for this room type."
                            className="rounded-b-[12px] border border-t-0 border-border bg-card px-6 py-12 text-center"
                        />
                    ) : filteredRooms.length === 0 ? (
                        <EmptyState
                            title="No matching rooms"
                            message="Try another room number or status filter."
                            className="rounded-b-[12px] border border-t-0 border-border bg-card px-6 py-12 text-center"
                        />
                    ) : (
                        <>
                            <div className="hidden overflow-x-auto rounded-b-[12px] border border-t-0 border-border bg-card lg:block">
                                <table className="w-full min-w-[820px] text-left">
                                    <caption className="sr-only">Physical rooms</caption>
                                    <thead>
                                        <tr className="h-10 bg-background text-[9px] font-bold uppercase text-muted-foreground">
                                            <th scope="col" className="px-4">Room #</th>
                                            <th scope="col" className="px-3">Room Type</th>
                                            <th scope="col" className="px-3">Floor &amp; Wing</th>
                                            <th scope="col" className="px-3">Operational Status</th>
                                            <th scope="col" className="px-3">Nightly Rate</th>
                                            <th scope="col" className="px-4 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {filteredRooms.map((room) => (
                                            <tr key={room.id} className="text-[10px] hover:bg-background">
                                                <td className="px-4 py-3 font-bold text-foreground">
                                                    {room.roomNumber}
                                                </td>
                                                <td className="px-3 py-3 font-semibold text-muted-foreground">
                                                    {activeRoomType?.name ?? contextData.roomType.name}
                                                </td>
                                                <td className="px-3 py-3 text-muted-foreground">
                                                    Floor {room.floor}
                                                </td>
                                                <td className="px-3 py-3">
                                                    <span className={`inline-flex rounded-full px-2 py-1 text-[9px] font-bold ${
                                                        room.isActive
                                                            ? "bg-green-50 dark:bg-green-950 text-green-800 dark:text-green-200"
                                                            : "bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-200"
                                                    }`}>
                                                        {room.isActive ? "Ready" : "Maintenance"}
                                                    </span>
                                                </td>
                                                <td className="px-3 py-3 font-bold text-foreground">
                                                    {formatCurrency(activeRoomType?.pricePerNight ?? contextData.roomType.pricePerNight)}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex justify-end gap-2">
                                                        <Link
                                                            to={editRoomPath(activeTypeId, room.id)}
                                                            className="h-8 rounded-[8px] border border-border px-3 py-2 text-center text-[9px] font-bold text-muted-foreground hover:bg-background"
                                                        >
                                                            Edit Room
                                                        </Link>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="grid gap-3 lg:hidden">
                                {filteredRooms.map((room) => (
                                    <article
                                        key={room.id}
                                        className="rounded-[12px] border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <span className="rounded-[8px] border border-border bg-background px-2 py-1 text-[11px] font-bold text-muted-foreground">
                                                {room.roomNumber}
                                            </span>
                                            <span className={`rounded-full px-2 py-1 text-[9px] font-bold ${
                                                room.isActive
                                                    ? "bg-green-50 dark:bg-green-950 text-green-800 dark:text-green-200"
                                                    : "bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-200"
                                            }`}>
                                                {room.isActive ? "Ready" : "Maintenance"}
                                            </span>
                                        </div>
                                        <h2 className="mt-3 text-[16px] font-bold text-foreground">
                                            {activeRoomType?.name ?? contextData.roomType.name}
                                        </h2>
                                        <p className="mt-1 text-[10px] text-muted-foreground">
                                            Floor {room.floor}
                                        </p>
                                        <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                                            <p className="text-[11px] font-bold text-foreground">
                                                {formatCurrency(activeRoomType?.pricePerNight ?? contextData.roomType.pricePerNight)}
                                                <span className="font-normal text-muted-foreground"> /night</span>
                                            </p>
                                            <Link
                                                to={editRoomPath(activeTypeId, room.id)}
                                                className="h-8 rounded-[8px] border border-border px-3 py-2 text-[9px] font-bold text-muted-foreground hover:bg-background"
                                            >
                                                Edit Room
                                            </Link>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </>
                    )}
                </section>
            </div>
        </div>
    );
}
