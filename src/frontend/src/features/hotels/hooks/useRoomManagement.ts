import { useCallback, useState } from "react";

import {
    getRoomsByRoomType,
    createRoom,
    updateRoom,
    toggleRoomStatus,
} from "../../../services/roomService";

import type {
    Room,
    CreateRoomRequest,
    UpdateRoomRequest,
} from "../../../types/room";
import { useAsyncData } from "../../../hooks/useAsyncData";
import { getErrorMessage } from "../../../utils/getErrorMessage";

export function useRoomManagement(roomTypeId: string) {
    const fetchRooms = useCallback(
        () => getRoomsByRoomType(roomTypeId),
        [roomTypeId],
    );
    const {
        data: rooms,
        setData: setRooms,
        loading,
        error,
        setError,
        load: loadRooms,
    } = useAsyncData({
        fetchData: fetchRooms,
        dependencies: [fetchRooms],
        fallbackError: "Failed to load rooms.",
        initialData: [] as Room[],
    });
    const [saving, setSaving] = useState(false);
    const [success, setSuccess] = useState("");

    async function addRoom(data: CreateRoomRequest) {
        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const room = await createRoom(data);

            setRooms((current) => [...current, room]);
            setSuccess("Room created successfully.");
        } catch (err) {
            setError(getErrorMessage(err, "Failed to create room."));
            throw err;
        } finally {
            setSaving(false);
        }
    }

    async function editRoom(
        id: string,
        data: UpdateRoomRequest
    ) {
        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const updatedRoom = await updateRoom(id, data);

            setRooms((current) =>
                current.map((room) =>
                    room.id === id ? updatedRoom : room
                )
            );

            setSuccess("Room updated successfully.");
        } catch (err) {
            setError(getErrorMessage(err, "Failed to update room."));
            throw err;
        } finally {
            setSaving(false);
        }
    }

    async function changeRoomStatus(id: string) {
        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const updatedRoom = await toggleRoomStatus(id);

            setRooms((current) =>
                current.map((room) =>
                    room.id === id ? updatedRoom : room
                )
            );

            setSuccess("Room status updated successfully.");
        } catch (err) {
            setError(getErrorMessage(err, "Failed to update room status."));
            throw err;
        } finally {
            setSaving(false);
        }
    }

    return {
        rooms,
        loading,
        saving,
        error,
        success,
        setError,
        setSuccess,
        loadRooms,
        addRoom,
        editRoom,
        changeRoomStatus,
    };
}