import { useEffect, useState } from "react";

import { getRoomsByRoomType } from "../../../services/roomService";
import type { Room } from "../../../types/room";
import type { RoomType } from "../../../types/roomType";

export function useHotelRoomOptions(roomTypes: RoomType[]) {
  const [roomOptions, setRoomOptions] = useState<Record<string, Room[]>>({});

  useEffect(() => {
    let active = true;

    Promise.all(
      roomTypes.map(async (roomType) => [
        roomType.id,
        await getRoomsByRoomType(roomType.id),
      ] as const),
    )
      .then((entries) => {
        if (active) setRoomOptions(Object.fromEntries(entries));
      })
      .catch(() => {
        if (active) setRoomOptions({});
      });

    return () => {
      active = false;
    };
  }, [roomTypes]);

  return roomOptions;
}
