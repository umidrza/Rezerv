import { useState } from "react";
import { useParams } from "react-router";

import { useRoomManagement } from "../hooks/useRoomManagement";

import RoomManagementCard from "../components/RoomManagementCard";
import RoomFormModal from "../components/RoomFormModal";

import LoadingState from "../../../components/LoadingState";
import ErrorMessage from "../../../components/ErrorMessage";
import SuccessMessage from "../../../components/SuccessMessage";

import type { Room } from "../../../types/room";

export default function RoomManagementPage() {
    const { roomTypeId } = useParams();
    const {
        rooms,
        loading,
        saving,
        error,
        success,
        addRoom,
        editRoom,
        changeRoomStatus,
    } = useRoomManagement(roomTypeId ?? "");

    const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    function handleAddRoom() {
        setSelectedRoom(null);
        setIsModalOpen(true);
    }

    function handleEditRoom(room: Room) {
        setSelectedRoom(room);
        setIsModalOpen(true);
    }

    function handleCloseModal() {
        setIsModalOpen(false);
        setSelectedRoom(null);
    }

    async function handleToggleStatus(roomId: string) {
        try {
            await changeRoomStatus(roomId);
        } catch {
            // The hook already updates the error state.
        }
    }

    if (!roomTypeId) {
        return (
            <ErrorMessage message="Room type ID is missing." />
        );
    }

    if (loading) {
        return <LoadingState message="Loading rooms..." />;
    }

    return (
        <div className="page-container">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-orange-700">Property management</p>
                    <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
                        Room Management
                    </h1>
                    <p className="mt-2 text-slate-600">
                        Manage rooms for this room type.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleAddRoom}
                    className="rounded-lg bg-orange-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-700"
                >
                    Add Room
                </button>
            </div>

            {error && (
                <div className="mb-4">
                    <ErrorMessage message={error} />
                </div>
            )}

            {success && (
                <SuccessMessage
                    message={success}
                    className="mb-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700"
                />
            )}

            {rooms.length === 0 ? (
                <div className="rounded-xl bg-white p-10 text-center shadow-sm">
                    <p className="text-slate-600">
                        No rooms have been added to this room type yet.
                    </p>
                </div>
            ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {rooms.map((room) => (
                        <RoomManagementCard
                            key={room.id}
                            room={room}
                            saving={saving}
                            onEdit={handleEditRoom}
                            onToggleStatus={handleToggleStatus}
                        />
                    ))}
                </div>
            )}

            {isModalOpen && (
                <RoomFormModal
                    roomTypeId={roomTypeId}
                    room={selectedRoom}
                    saving={saving}
                    onClose={handleCloseModal}
                    onCreate={addRoom}
                    onUpdate={editRoom}
                />
            )}
        </div>
    );
}
