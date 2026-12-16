import { useCallback } from "react";
import type { Room } from "../../../types/room";
import { getRoomsByRoomType } from "../../../services/roomService";
import { useAsyncData } from "../../../hooks/useAsyncData";
import ErrorMessage from "../../../components/ErrorMessage";

interface RoomCardProps {
    roomTypeId: string;
    selectedRoomId: string | null;
    onRoomSelect: (roomId: string) => void;
}

export default function RoomCard({
    roomTypeId,
    selectedRoomId,
    onRoomSelect,
}: RoomCardProps) {
    const fetchRooms = useCallback(async () => {
        const result = await getRoomsByRoomType(roomTypeId);
        return result.filter((room) => room.isActive);
    }, [roomTypeId]);
    const { data: rooms, loading, error } = useAsyncData({
        fetchData: fetchRooms,
        fallbackError: "Failed to load rooms.",
        initialData: [] as Room[],
    });

    if (loading) {
        return <p className="text-sm text-slate-500">Loading rooms...</p>;
    }

    if (error) {
        return <ErrorMessage message={error} className="text-sm text-red-600" />;
    }

    if (rooms.length === 0) {
        return <p className="text-sm text-slate-500">No rooms available.</p>;
    }

    return (
        <div className="mt-4 space-y-3">
            <h4 className="font-semibold text-slate-800">
                Select a room
            </h4>

            {rooms.map((room) => (
                <label
                    key={room.id}
                    className={`flex cursor-pointer items-center justify-between rounded-lg border p-4 transition ${
                        selectedRoomId === room.id
                            ? "border-orange-500 bg-orange-50"
                            : "border-slate-200 hover:border-orange-300 focus-within:ring-2 focus-within:ring-orange-200"
                    }`}
                >
                    <div>
                        <p className="font-medium text-slate-900">
                            Room {room.roomNumber}
                        </p>

                        <p className="text-sm text-slate-500">
                            Floor {room.floor}
                        </p>
                    </div>

                    <input
                        type="radio"
                        name={`room-${roomTypeId}`}
                        value={room.id}
                        checked={selectedRoomId === room.id}
                        onChange={() => onRoomSelect(room.id)}
                        className="h-4 w-4 accent-orange-500"
                    />
                </label>
            ))}
        </div>
    );
}
