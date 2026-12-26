import { useCallback, useEffect, useState } from "react";

import {
  deleteRoomImage,
  getRoomImages,
  reorderRoomImages,
  setPrimaryRoomImage,
  uploadRoomImages,
} from "../../../services/roomImageService";
import type { RoomImage } from "../../../types/room";

export function useRoomImages(roomId: string) {
  const [images, setImages] = useState<RoomImage[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setImages(await getRoomImages(roomId));
    } catch {
      setError("Failed to load room images.");
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      void load();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [load]);

  async function upload(files: File[]) {
    await uploadRoomImages(roomId, files);
    await load();
  }

  async function reorder(nextImages: RoomImage[]) {
    setImages(nextImages);
    await reorderRoomImages(roomId, nextImages.map((image) => image.id));
  }

  async function setPrimary(imageId: string) {
    await setPrimaryRoomImage(roomId, imageId);
    await load();
  }

  async function remove(imageId: string) {
    await deleteRoomImage(roomId, imageId);
    await load();
  }

  return { images, setImages, loading, error, setError, load, upload, reorder, setPrimary, remove };
}
