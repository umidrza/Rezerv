interface HotelDetailsGalleryProps {
  hotelName: string;
  images: string[];
}

export default function HotelDetailsGallery({
  hotelName,
  images,
}: HotelDetailsGalleryProps) {
  return (
    <div className="mt-5 grid grid-cols-1 gap-3 overflow-hidden rounded-[16px] lg:grid-cols-4 lg:grid-rows-2">
      {images.length > 0 && (
        <img
          src={images[0]}
          alt={`${hotelName}, photo 1 of ${images.length}`}
          className="sr-only"
        />
      )}
      <img
        src={images[0]}
        alt={`${hotelName}, photo 1 of ${Math.max(images.length, 5)}`}
        className="h-64 w-full object-cover lg:col-span-2 lg:row-span-2 lg:h-[384px]"
      />
      {images.slice(1, 5).map((image, index) => (
        <img
          key={image}
          src={image}
          alt={`${hotelName}, photo ${index + 2} of ${Math.max(images.length, 5)}`}
          className="hidden h-[186px] w-full object-cover lg:block"
        />
      ))}
      <button type="button" className="absolute hidden" aria-hidden="true" />
    </div>
  );
}
