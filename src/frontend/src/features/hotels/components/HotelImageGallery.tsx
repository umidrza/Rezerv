
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { getHotelImages } from "../../../services/hotelImageService";
import { getAssetUrl } from "../../../services/api";

import type { HotelImage } from "../../../types/hotel";

interface HotelImageGalleryProps {
    hotelId: string;
    hotelName: string;
    primaryImageId: string | null;
    primaryImageUrl: string | null;
}

interface GalleryImage {
    id: string;
    url: string;
}

export default function HotelImageGallery({
    hotelId,
    hotelName,
    primaryImageId,
    primaryImageUrl,
}: HotelImageGalleryProps) {
    const [images, setImages] = useState<GalleryImage[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadImages() {
            try {
                setLoading(true);

                const result: HotelImage[] = await getHotelImages(hotelId);

                const galleryImages = result.map((image) => ({
                    id: image.id,
                    url: getAssetUrl(image.imageUrl),
                }));

                if (
                    primaryImageUrl &&
                    !result.some((image) => image.id === primaryImageId)
                ) {
                    galleryImages.unshift({
                        id: "primary",
                        url: getAssetUrl(primaryImageUrl),
                    });
                }

                const primaryIndex = galleryImages.findIndex(
                    (image) => image.id === primaryImageId
                );

                setImages(galleryImages);
                setCurrentIndex(primaryIndex >= 0 ? primaryIndex : 0);
            } catch {
                setImages(
                    primaryImageUrl
                        ? [{ id: "primary", url: getAssetUrl(primaryImageUrl) }]
                        : []
                );
                setCurrentIndex(0);
            } finally {
                setLoading(false);
            }
        }

        loadImages();
    }, [hotelId, primaryImageId, primaryImageUrl]);

    function showPrevious() {
        setCurrentIndex((current) =>
            current === 0 ? images.length - 1 : current - 1
        );
    }

    function showNext() {
        setCurrentIndex((current) =>
            current === images.length - 1 ? 0 : current + 1
        );
    }

    if (loading) {
        return (
            <div
                role="status"
                aria-live="polite"
                className="aspect-[4/3] animate-pulse rounded-xl bg-slate-200 sm:aspect-[2/1] lg:aspect-auto lg:h-96"
            >
                <span className="sr-only">Loading hotel photos</span>
            </div>
        );
    }

    if (images.length === 0) {
        return (
            <div className="flex aspect-[4/3] items-center justify-center rounded-xl bg-slate-100 text-slate-500 sm:aspect-[2/1] lg:aspect-auto lg:h-96">
                No images available
            </div>
        );
    }

    return (
        <div
            role="region"
            aria-roledescription="carousel"
            aria-label={`${hotelName} photo gallery`}
            className="space-y-4"
        >
            <div className="group relative overflow-hidden rounded-xl bg-slate-200">
                <img
                    src={images[currentIndex].url}
                    alt={`${hotelName}, photo ${currentIndex + 1} of ${images.length}`}
                    className="aspect-[4/3] w-full object-cover sm:aspect-[2/1] lg:aspect-auto lg:h-96"
                />

                {images.length > 1 && (
                    <>
                        <button
                            type="button"
                            onClick={showPrevious}
                            aria-label={`Previous photo of ${hotelName}`}
                            className="absolute left-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white shadow-sm transition hover:bg-black/75 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-300 sm:left-4"
                        >
                            <ChevronLeft size={22} aria-hidden="true" />
                        </button>

                        <button
                            type="button"
                            onClick={showNext}
                            aria-label={`Next photo of ${hotelName}`}
                            className="absolute right-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white shadow-sm transition hover:bg-black/75 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-300 sm:right-4"
                        >
                            <ChevronRight size={22} aria-hidden="true" />
                        </button>

                        <div
                            role="status"
                            aria-live="polite"
                            className="absolute bottom-4 right-4 rounded-full bg-black/60 px-3 py-1 text-sm text-white"
                        >
                            {currentIndex + 1} / {images.length}
                        </div>
                    </>
                )}
            </div>

            {images.length > 1 && (
                <div className="flex justify-center gap-2">
                    {images.map((image, index) => (
                        <button
                            key={image.id}
                            type="button"
                            onClick={() => setCurrentIndex(index)}
                            aria-label={`Show photo ${index + 1} of ${hotelName}`}
                            aria-pressed={currentIndex === index}
                            className={`h-2.5 rounded-full transition-all ${
                                currentIndex === index
                                    ? "w-7 bg-orange-500"
                                    : "w-2.5 bg-slate-300 hover:bg-slate-400"
                            }`}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
