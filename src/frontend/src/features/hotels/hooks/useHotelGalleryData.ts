import { useCallback, useState } from "react";

import { getAssetUrl } from "../../../shared/api/client";
import { getHotelImages } from "../api/hotelImageService";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";

export interface GalleryImage {
  id: string;
  url: string;
}

export function useHotelGalleryData(
  hotelId: string,
  primaryImageId: string | null,
  primaryImageUrl: string | null,
) {
  const fetchGallery = useCallback(async () => {
    const result = await getHotelImages(hotelId);
    const galleryImages = result.map((image) => ({
      id: image.id,
      url: getAssetUrl(image.imageUrl),
    }));

    if (primaryImageUrl && !result.some((image) => image.id === primaryImageId)) {
      galleryImages.unshift({
        id: "primary",
        url: getAssetUrl(primaryImageUrl),
      });
    }

    return galleryImages;
  }, [hotelId, primaryImageId, primaryImageUrl]);

  const fallback = primaryImageUrl
    ? [{ id: "primary", url: getAssetUrl(primaryImageUrl) }]
    : [];

  const asyncGallery = useAsyncData({
    fetchData: fetchGallery,
    fallbackError: "Failed to load hotel photos.",
    initialData: fallback,
    enabled: Boolean(hotelId),
  });

  const [currentIndex, setCurrentIndex] = useState(0);
  const [userSelectedIndex, setUserSelectedIndex] = useState(false);
  const primaryIndex = asyncGallery.data.findIndex(
    (image) => image.id === primaryImageId,
  );
  const effectiveIndex = userSelectedIndex
    ? currentIndex
    : primaryIndex >= 0
      ? primaryIndex
      : 0;

  return {
    images: asyncGallery.data,
    loading: asyncGallery.loading,
    currentIndex: effectiveIndex,
    setCurrentIndex: (index: number) => {
      setUserSelectedIndex(true);
      setCurrentIndex(index);
    },
  };
}
