import { useCallback } from "react";

import {
  getHotelById,
  getRoomTypesByHotel,
} from "../../../services/hotelService";

import type { Hotel } from "../../../types/hotel";
import type { RoomType } from "../../../types/roomType";

import { useAsyncData } from "../../../hooks/useAsyncData";

export function useHotelDetails(id: string | undefined) {
  const fetchHotelDetails = useCallback(async () => {
    if (!id) {
      throw new Error("Hotel not found.");
    }

    const [hotel, roomTypes] = await Promise.all([
      getHotelById(id),
      getRoomTypesByHotel(id),
    ]);

    return { hotel, roomTypes };
  }, [id]);

  const { data, loading, error } = useAsyncData({
    fetchData: fetchHotelDetails,
    dependencies: [fetchHotelDetails],
    fallbackError: "Failed to load hotel details.",
    initialData: {
      hotel: null as Hotel | null,
      roomTypes: [] as RoomType[],
    },
  });

  return {
    hotel: data.hotel,
    roomTypes: data.roomTypes,
    loading,
    error,
  };
}
