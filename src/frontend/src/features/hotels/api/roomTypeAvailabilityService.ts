import { getJson, postJson, putJson } from "../../../shared/api/client";
import type {
  RoomTypeAvailabilityCalendar,
  RoomTypeAvailabilityDay,
} from "../types/roomTypeAvailability";

const availabilityPath = (roomTypeId: string) =>
  `/roomtypes/${encodeURIComponent(roomTypeId)}/availability`;

export function getRoomTypeAvailability(
  roomTypeId: string,
  year: number,
  month: number,
  signal?: AbortSignal,
): Promise<RoomTypeAvailabilityCalendar> {
  return getJson<RoomTypeAvailabilityCalendar>(
    `${availabilityPath(roomTypeId)}?year=${year}&month=${month}`,
    { signal },
  );
}

export function setRoomTypeAvailability(
  roomTypeId: string,
  date: string,
  availableInventory: number,
): Promise<RoomTypeAvailabilityDay> {
  return putJson<RoomTypeAvailabilityDay>(availabilityPath(roomTypeId), {
    date,
    availableInventory,
  });
}

export function blockRoomTypeAvailability(
  roomTypeId: string,
  date: string,
): Promise<RoomTypeAvailabilityDay> {
  return postJson<RoomTypeAvailabilityDay>(
    `${availabilityPath(roomTypeId)}/block`,
    { date },
  );
}
