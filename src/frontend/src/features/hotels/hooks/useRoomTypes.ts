import { useCallback, useState } from "react";
import {
  createRoomType as createRoomTypeRequest,
  getRoomTypesByHotel,
  updateRoomType as updateRoomTypeRequest,
} from "../api/hotelService";
import { getErrorMessage } from "../../../shared/lib/getErrorMessage";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import type {
  CreateRoomTypeRequest,
  RoomType,
  UpdateRoomTypeRequest,
} from "../types/roomType";

export function useRoomTypes(hotelId: string) {
  const fetchRoomTypes = useCallback(
    (signal: AbortSignal) => getRoomTypesByHotel(hotelId, signal),
    [hotelId],
  );
  const {
    data: roomTypes,
    setData: setRoomTypes,
    loading,
    error,
    setError,
    load,
  } = useAsyncData({
    fetchData: fetchRoomTypes,
    fallbackError: "Failed to load room types.",
    initialData: [] as RoomType[],
    enabled: Boolean(hotelId),
  });
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");

  async function createRoomType(data: CreateRoomTypeRequest) {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const roomType = await createRoomTypeRequest(data);
      setRoomTypes((current) => [...current, roomType]);
      setSuccess("Room type created successfully.");
      return roomType;
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Failed to create room type."));
      throw requestError;
    } finally {
      setSaving(false);
    }
  }

  async function updateRoomType(
    id: string,
    data: UpdateRoomTypeRequest,
  ) {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const updatedRoomType = await updateRoomTypeRequest(id, data);
      setRoomTypes((current) =>
        current.map((roomType) =>
          roomType.id === id ? updatedRoomType : roomType,
        ),
      );
      setSuccess("Room type updated successfully.");
      return updatedRoomType;
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Failed to update room type."));
      throw requestError;
    } finally {
      setSaving(false);
    }
  }

  return {
    roomTypes,
    loading,
    saving,
    error,
    success,
    load,
    createRoomType,
    updateRoomType,
  };
}
