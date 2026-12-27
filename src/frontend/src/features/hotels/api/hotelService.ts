
import {
  buildQueryString,
  getJson,
  postJson,
  putJson,
} from "../../../shared/api/client";

import type {
    Hotel,
    SearchHotelsParams,
    PaginatedResult,
    UpdateHotelRequest,
} from "../types/hotel";

import type {
  CreateRoomTypeRequest,
  RoomType,
  UpdateRoomTypeRequest,
} from "../types/roomType";

export function searchHotels(
    params: SearchHotelsParams,
    signal?: AbortSignal
): Promise<PaginatedResult<Hotel>> {
    const endpoint = `/hotels/search${buildQueryString(
        { ...params },
        { omitEmptyStrings: true }
    )}`;

    return getJson<PaginatedResult<Hotel>>(endpoint, { signal });
}

export function getHotelById(id: string): Promise<Hotel> {
    return getJson<Hotel>(
        `/hotels/${encodeURIComponent(id)}`
    );
}

export function getRoomTypesByHotel(
    hotelId: string,
    signal?: AbortSignal
): Promise<RoomType[]> {
    return getJson<RoomType[]>(
        `/roomtypes/hotel/${encodeURIComponent(hotelId)}`,
        { signal }
    );
}

export function getRoomTypeById(
    roomTypeId: string,
    signal?: AbortSignal
): Promise<RoomType> {
    return getJson<RoomType>(
        `/roomtypes/${encodeURIComponent(roomTypeId)}`,
        { signal }
    );
}

export function createRoomType(
  data: CreateRoomTypeRequest
): Promise<RoomType> {
  return postJson<RoomType>("/roomtypes", data);
}

export function updateRoomType(
  id: string,
  data: UpdateRoomTypeRequest
): Promise<RoomType> {
  return putJson<RoomType>(`/roomtypes/${encodeURIComponent(id)}`, data);
}

export function getMyHotels(): Promise<Hotel[]> {
    return getJson<Hotel[]>("/hotels/my-hotels");
}

export function updateHotel(
    id: string,
    data: UpdateHotelRequest
): Promise<Hotel> {
    return putJson<Hotel>(`/hotels/${encodeURIComponent(id)}`, data);
}

export function activateHotel(id: string): Promise<void> {
    return putJson<void>(`/hotels/${encodeURIComponent(id)}/activate`);
}

export function deactivateHotel(id: string): Promise<void> {
    return putJson<void>(`/hotels/${encodeURIComponent(id)}/deactivate`);
}
