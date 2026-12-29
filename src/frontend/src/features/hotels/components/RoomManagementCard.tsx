import type { Room } from "../types/room";
import RoomImagesManager from "./RoomImagesManager";
import { Link } from "react-router";
import { editRoomPath } from "../../../shared/routing/routes";

interface RoomManagementCardProps {
    room: Room;
    roomTypeId: string;
    saving: boolean;
    onToggleStatus: (roomId: string) => void;
}

export default function RoomManagementCard({
    room,
    roomTypeId,
    saving,
    onToggleStatus,
}: RoomManagementCardProps) {
    return (
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-start justify-between">
                <div>
                    <h3 className="text-lg font-semibold text-foreground">
                        Room {room.roomNumber}
                    </h3>

                    <p className="mt-1 text-sm text-muted-foreground">
                        Floor {room.floor}
                    </p>
                </div>

                <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                        room.isActive
                            ? "bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-200"
                            : "bg-muted text-muted-foreground"
                    }`}
                >
                    {room.isActive ? "Active" : "Inactive"}
                </span>
            </div>

            <div className="mt-5 flex gap-3">
                <Link
                    to={editRoomPath(roomTypeId, room.id)}
                    className="flex-1 rounded-lg border border-input px-4 py-2 text-center text-sm font-medium text-foreground hover:bg-muted"
                >
                    Edit
                </Link>

                <button
                    type="button"
                    onClick={() => onToggleStatus(room.id)}
                    disabled={saving}
                    className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50 ${
                        room.isActive
                            ? "bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950"
                            : "bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-200 hover:bg-green-100 dark:hover:bg-green-950"
                    }`}
                >
                    {room.isActive ? "Deactivate" : "Activate"}
                </button>
            </div>
            <RoomImagesManager roomId={room.id} roomNumber={room.roomNumber} />
        </div>
    );
}
