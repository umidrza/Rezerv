import ImageGallery from "../../../components/shared/ImageGallery";

interface RoomDetailsGalleryProps {
  roomTypeName: string;
  hotelName: string;
  images: string[];
  galleryIndex: number;
  lightboxOpen: boolean;
  primaryAltText?: string;
  onGalleryIndexChange: (index: number) => void;
  onLightboxOpenChange: (open: boolean) => void;
}

export default function RoomDetailsGallery({
  roomTypeName,
  hotelName,
  images,
  galleryIndex,
  lightboxOpen,
  primaryAltText,
  onGalleryIndexChange,
  onLightboxOpenChange,
}: RoomDetailsGalleryProps) {
  return (
    <ImageGallery
      images={images.map((image, index) => ({
        src: image,
        alt: primaryAltText || `${roomTypeName} at ${hotelName}, photo ${index + 1}`,
      }))}
      label={roomTypeName}
      variant="detail"
      index={galleryIndex}
      lightboxOpen={lightboxOpen}
      onIndexChange={onGalleryIndexChange}
      onLightboxOpenChange={onLightboxOpenChange}
    />
  );
}
