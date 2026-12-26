import { useState } from "react";
import { useParams } from "react-router";

import { useRoomManagement } from "../hooks/useRoomManagement";

import RoomManagementCard from "../components/RoomManagementCard";
import RoomFormModal from "../components/RoomFormModal";

import LoadingState from "../../../shared/components/LoadingState";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import SuccessMessage from "../../../shared/components/SuccessMessage";

import type { Room } from "../types/room";
import EmptyState from "../../../shared/components/EmptyState";
import PropertyManagementHeader from "../components/PropertyManagementHeader";
import { Button } from "../../../shared/components/ui/button";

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
            <PropertyManagementHeader
                title="Room Management"
                description="Manage rooms for this room type."
                action={
                    <Button
                        type="button"
                        onClick={handleAddRoom}
                        className="rounded-lg bg-orange-700 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-800"
                    >
                        Add Room
                    </Button>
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
                    className="mb-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700"
                />
            )}

            {rooms.length === 0 ? (
                <EmptyState
                    message="No rooms have been added to this room type yet."
                    className="rounded-xl bg-white p-10 text-center shadow-sm"
                    messageClassName="text-slate-600"
                />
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
