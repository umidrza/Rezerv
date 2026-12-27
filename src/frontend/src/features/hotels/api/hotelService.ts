
import {
  apiRequest,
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
  CreateRoomTypeWizardRequest,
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

export function createRoomTypeWizard(
  data: CreateRoomTypeWizardRequest
): Promise<RoomType> {
  const formData = new FormData();
  formData.append("HotelId", data.hotelId);
  formData.append("Name", data.name);
  formData.append("Description", data.description);
  formData.append("RoomSizeSquareMeters", String(data.roomSizeSquareMeters));
  formData.append("NumberOfPhysicalRooms", String(data.numberOfPhysicalRooms));
  formData.append("MaximumAdults", String(data.maximumAdults));
  formData.append("MaximumChildren", String(data.maximumChildren));
  formData.append("RoomNumberPrefix", data.roomNumberPrefix);
  formData.append("Floor", String(data.floor));
  formData.append("PricePerNight", String(data.pricePerNight));
  data.beds.forEach((bed, index) => {
    formData.append(`Beds[${index}].BedType`, bed.bedType);
    formData.append(`Beds[${index}].Quantity`, String(bed.quantity));
  });
  data.amenities.forEach((amenity, index) => {
    formData.append(`Amenities[${index}]`, amenity);
  });
  data.images.forEach((image) => formData.append("Images", image));

  return apiRequest<RoomType>("/roomtypes/wizard", {
    method: "POST",
    body: formData,
  });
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
