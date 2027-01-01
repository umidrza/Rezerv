import { useCallback, useEffect, useState } from "react";

import { getHotelById, getRoomTypeById } from "../api/hotelService";
import { getRoomsByRoomType } from "../api/roomService";
import type { Hotel } from "../types/hotel";
import type { Room } from "../types/room";
import type { RoomType as RoomTypeEntity } from "../types/roomType";
import { getErrorMessage } from "../../../shared/lib/getErrorMessage";

export function useRoomDetails(hotelId: string | undefined, roomTypeId: string | undefined) {
  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [roomType, setRoomType] = useState<RoomTypeEntity | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDetails = useCallback(async () => {
    if (!hotelId || !roomTypeId) return;

    setLoading(true);
    setError("");

    try {
      const [hotelResult, roomTypeResult, roomsResult] = await Promise.all([
        getHotelById(hotelId),
        getRoomTypeById(roomTypeId),
        getRoomsByRoomType(roomTypeId),
      ]);

      if (roomTypeResult.hotelId !== hotelId) {
        throw new Error("This room type does not belong to the selected hotel.");
      }

      setHotel(hotelResult);
      setRoomType(roomTypeResult);
      setRooms(roomsResult.filter((room) => room.isActive));
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load room details."));
    } finally {
      setLoading(false);
    }
  }, [hotelId, roomTypeId]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      void loadDetails();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [loadDetails]);

  return { hotel, roomType, rooms, loading, error, refresh: loadDetails };
}
