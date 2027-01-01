import { deleteJson, getJson, postJson } from "../../../shared/api/client";
import type { Hotel } from "../types/hotel";

export function getMyFavorites(signal?: AbortSignal): Promise<Hotel[]> {
    return getJson<Hotel[]>("/favorites", { signal });
}

export function addFavorite(hotelId: string): Promise<void> {
    return postJson<void>(`/favorites/${encodeURIComponent(hotelId)}`);
}

export function removeFavorite(hotelId: string): Promise<void> {
    return deleteJson<void>(`/favorites/${encodeURIComponent(hotelId)}`);
}

export function isFavorite(hotelId: string): Promise<boolean> {
    return getJson<boolean>(
        `/favorites/${encodeURIComponent(hotelId)}/status`
    );
}