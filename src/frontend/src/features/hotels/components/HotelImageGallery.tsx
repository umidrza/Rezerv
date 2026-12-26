
import ImageGallery from "../../../shared/components/ImageGallery";
import LoadingState from "../../../shared/components/LoadingState";
import { useHotelGalleryData } from "../hooks/useHotelGalleryData";

interface HotelImageGalleryProps {
    hotelId: string;
    hotelName: string;
    primaryImageId: string | null;
    primaryImageUrl: string | null;
}

export default function HotelImageGallery({
    hotelId,
    hotelName,
    primaryImageId,
    primaryImageUrl,
}: HotelImageGalleryProps) {
    const {
        images,
        loading,
        currentIndex,
        setCurrentIndex,
    } = useHotelGalleryData(hotelId, primaryImageId, primaryImageUrl);

    if (loading) {
        return <LoadingState message="Loading hotel photos" />;
    }

    return (
        <ImageGallery
            images={images.map((image, index) => ({
                src: image.url,
                alt: `${hotelName}, photo ${index + 1} of ${images.length}`,
            }))}
            label={hotelName}
            variant="carousel"
            index={currentIndex}
            onIndexChange={setCurrentIndex}
        />
    );
}
