import { getJson, patchJson, postJson, putJson } from "../../../shared/api/client";

import type {
    Room,
    CreateRoomRequest,
    UpdateRoomRequest,
} from "../types/room";

export function getRoomsByRoomType(
    roomTypeId: string
): Promise<Room[]> {
    return getJson<Room[]>(
        `/rooms/roomtype/${encodeURIComponent(roomTypeId)}`
    );
}

export function getRoom(roomId: string): Promise<Room> {
    return getJson<Room>(`/rooms/${encodeURIComponent(roomId)}`);
}

export function createRoom(
    data: CreateRoomRequest
): Promise<Room> {
    return postJson<Room>("/rooms", data);
}

export function updateRoom(
    id: string,
    data: UpdateRoomRequest
): Promise<Room> {
    return putJson<Room>(`/rooms/${encodeURIComponent(id)}`, data);
}

export function toggleRoomStatus(id: string): Promise<Room> {
    return patchJson<Room>(`/rooms/${encodeURIComponent(id)}/status`);
}