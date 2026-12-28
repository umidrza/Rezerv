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
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between">
                <div>
                    <h3 className="text-lg font-semibold text-slate-900">
                        Room {room.roomNumber}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                        Floor {room.floor}
                    </p>
                </div>

                <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                        room.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-slate-100 text-slate-600"
                    }`}
                >
                    {room.isActive ? "Active" : "Inactive"}
                </span>
            </div>

            <div className="mt-5 flex gap-3">
                <Link
                    to={editRoomPath(roomTypeId, room.id)}
                    className="flex-1 rounded-lg border border-slate-300 px-4 py-2 text-center text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                    Edit
                </Link>

                <button
                    type="button"
                    onClick={() => onToggleStatus(room.id)}
                    disabled={saving}
                    className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium disabled:opacity-50 ${
                        room.isActive
                            ? "bg-red-50 text-red-600 hover:bg-red-100"
                            : "bg-green-50 text-green-700 hover:bg-green-100"
                    }`}
                >
                    {room.isActive ? "Deactivate" : "Activate"}
                </button>
            </div>
            <RoomImagesManager roomId={room.id} roomNumber={room.roomNumber} />
        </div>
    );
}
