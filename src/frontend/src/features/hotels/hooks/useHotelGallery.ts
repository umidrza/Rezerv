import { useCallback, useEffect, useState } from "react";

import { getAssetUrl } from "../../../services/api";
import { getHotelImages } from "../../../services/hotelImageService";
import type { Hotel } from "../../../types/hotel";

export function useHotelGallery(hotel: Hotel | null) {
  const [gallery, setGallery] = useState<string[]>([]);
  const hotelId = hotel?.id;

  const refreshGallery = useCallback(async () => {
    if (!hotelId) return [];
    try {
      const images = await getHotelImages(hotelId);
      const urls = images.map((image) => getAssetUrl(image.imageUrl));
      setGallery(urls);
      return urls;
    } catch {
      setGallery([]);
      return [];
    }
  }, [hotelId]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      void refreshGallery();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [refreshGallery]);

  const fallbackImages = [
    hotel?.primaryImageUrl ? getAssetUrl(hotel.primaryImageUrl) : "/images/hotel-exterior.png",
    "/images/hotel-pool.png",
    "/images/hotel-ocean-suite.png",
    "/images/hotel-garden-room.png",
    "/images/hotel-bathroom.png",
  ];

  return { gallery: gallery.length > 0 ? gallery : fallbackImages, refreshGallery };
}
