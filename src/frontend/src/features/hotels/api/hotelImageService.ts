import { apiRequest, deleteJson, getJson, putJson } from "../../../shared/api/client";
import type { HotelImage } from "../types/hotel";

export async function uploadHotelImage(
    hotelId: string,
    file: File
): Promise<HotelImage> {
    const formData = new FormData();

    formData.append("HotelId", hotelId);
    formData.append("File", file);

    return apiRequest<HotelImage>(
        "/hotel-images",
        {
            method: "POST",
            body: formData,
        }
    );
}

export function getHotelImages(
    hotelId: string
): Promise<HotelImage[]> {
    return getJson<HotelImage[]>(
        `/hotel-images/hotel/${encodeURIComponent(hotelId)}`
    );
}

export function setPrimaryHotelImage(
    hotelId: string,
    imageId: string
): Promise<void> {
    return putJson<void>(
        `/hotel-images/${encodeURIComponent(hotelId)}/${encodeURIComponent(imageId)}/primary`
    );
}

export function deleteHotelImage(
    hotelId: string,
    imageId: string
): Promise<void> {
    return deleteJson<void>(
        `/hotel-images/${encodeURIComponent(hotelId)}/${encodeURIComponent(imageId)}`
    );
}