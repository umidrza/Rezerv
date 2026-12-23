import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Users } from "lucide-react";

import { useAuth } from "../../auth/hooks/useAuth";
import { getRoomsByRoomType } from "../../../services/roomService";
import { getAssetUrl } from "../../../services/api";
import type { Room } from "../../../types/room";
import type { RoomType } from "../../../types/roomType";
import { formatCurrency } from "../../../utils/formatCurrency";

interface RoomTypeCardProps {
    roomType: RoomType;
    hotelId?: string;
    selectedRoomId?: string | null;
    onRoomSelect?: (roomId: string) => void;
}

export default function RoomTypeCard({
    roomType,
    hotelId,
    selectedRoomId,
    onRoomSelect,
}: RoomTypeCardProps) {
    const { isAdmin, isHotelManager } = useAuth();
    const [rooms, setRooms] = useState<Room[]>([]);
    const [loading, setLoading] = useState(true);
    const canManageRooms = isAdmin || isHotelManager;

    useEffect(() => {
        getRoomsByRoomType(roomType.id)
            .then(setRooms)
            .finally(() => setLoading(false));
    }, [roomType.id]);

    const activeRooms = rooms.filter(room => room.isActive);
    const primaryImage = activeRooms
        .flatMap(room => room.images ?? [])
        .find(image => image.isPrimary) ?? activeRooms
        .flatMap(room => room.images ?? [])[0];

    return (
        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="grid md:grid-cols-[280px_1fr]">
                {primaryImage ? (
                    <img
                        src={getAssetUrl(primaryImage.imageUrl)}
                        alt={primaryImage.altText || roomType.name}
                        loading="lazy"
                        className="h-52 w-full object-cover md:h-full"
                    />
                ) : (
                    <div className="flex h-52 items-center justify-center bg-slate-100 text-sm text-slate-500 md:h-full">
                        {loading ? "Loading photos…" : "No room photos"}
                    </div>
                )}

                <div className="flex flex-col p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                            <h3 className="text-xl font-semibold text-slate-950">{roomType.name}</h3>
                            {roomType.description && (
                                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{roomType.description}</p>
                            )}
                            <p className="mt-3 inline-flex items-center gap-2 text-sm text-slate-600">
                                <Users className="h-4 w-4" />
                                Up to {roomType.capacity} guests
                            </p>
                        </div>
                        <div className="text-right">
                            <p className="text-2xl font-bold text-orange-700">{formatCurrency(roomType.pricePerNight)}</p>
                            <p className="text-sm text-slate-500">per night</p>
                        </div>
                    </div>

                    {activeRooms.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                            {activeRooms.slice(0, 3).map(room => (
                                <label
                                    key={room.id}
                                    className={`rounded-full border px-3 py-1 text-xs cursor-pointer ${
                                        selectedRoomId === room.id
                                            ? "border-orange-500 bg-orange-50 text-orange-700"
                                            : "border-slate-200 text-slate-600"
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name={`room-type-${roomType.id}`}
                                        value={room.id}
                                        checked={selectedRoomId === room.id}
                                        onChange={() => onRoomSelect?.(room.id)}
                                        className="sr-only"
                                    />
                                    Room {room.roomNumber}
                                </label>
                            ))}
                        </div>
                    )}

                    <div className="mt-5 flex flex-wrap gap-3">
                        {hotelId ? (
                            <Link
                                to={`/hotels/${hotelId}/rooms/${roomType.id}`}
                                className="rounded-lg bg-orange-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-800"
                            >
                                View Room Details
                            </Link>
                        ) : (
                            <span className="rounded-lg bg-orange-700 px-5 py-2.5 text-sm font-semibold text-white">
                                View Room Details
                            </span>
                        )}
                        {canManageRooms && (
                            <Link
                                to={`/room-types/${roomType.id}/rooms`}
                                className="rounded-lg border border-orange-500 px-4 py-2.5 text-sm font-medium text-orange-700 hover:bg-orange-50"
                            >
                                Manage Rooms
                            </Link>
                        )}
                    </div>
                </div>
            </div>
        </article>
    );
}
