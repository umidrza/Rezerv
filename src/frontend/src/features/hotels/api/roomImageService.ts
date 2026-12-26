import { apiRequest, getJson, putJson, deleteJson } from "../../../shared/api/client";
import type { RoomImage } from "../types/room";

export function getRoomImages(roomId: string): Promise<RoomImage[]> {
    return getJson<RoomImage[]>(`/room-images/room/${encodeURIComponent(roomId)}`);
}

export function uploadRoomImages(roomId: string, files: File[], altText = ""): Promise<RoomImage[]> {
    const form = new FormData();
    form.append("roomId", roomId);
    form.append("altText", altText);
    files.forEach(file => form.append("files", file));
    return apiRequest<RoomImage[]>("/room-images", { method: "POST", body: form });
}

export function setPrimaryRoomImage(roomId: string, imageId: string): Promise<void> {
    return putJson<void>(`/room-images/${encodeURIComponent(roomId)}/${encodeURIComponent(imageId)}/primary`);
}

export function reorderRoomImages(roomId: string, imageIds: string[]): Promise<void> {
    return putJson<void>(`/room-images/${encodeURIComponent(roomId)}/reorder`, { imageIds });
}

export function deleteRoomImage(roomId: string, imageId: string): Promise<void> {
    return deleteJson<void>(`/room-images/${encodeURIComponent(roomId)}/${encodeURIComponent(imageId)}`);
}
