import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useState } from "react";

import ModalShell from "./ModalShell";

export interface GalleryImage {
  src: string;
  alt: string;
}

interface ImageGalleryProps {
  images: GalleryImage[];
  label: string;
  variant?: "carousel" | "detail";
  index?: number;
  lightboxOpen?: boolean;
  onIndexChange?: (index: number) => void;
  onLightboxOpenChange?: (open: boolean) => void;
}

export default function ImageGallery({
  images,
  label,
  variant = "carousel",
  index,
  lightboxOpen,
  onIndexChange,
  onLightboxOpenChange,
}: ImageGalleryProps) {
  const [internalIndex, setInternalIndex] = useState(0);
  const [internalLightboxOpen, setInternalLightboxOpen] = useState(false);
  const currentIndex = index ?? internalIndex;
  const isLightboxOpen = lightboxOpen ?? internalLightboxOpen;

  function setIndex(nextIndex: number) {
    if (index === undefined) setInternalIndex(nextIndex);
    onIndexChange?.(nextIndex);
  }

  function setLightboxOpen(open: boolean) {
    if (lightboxOpen === undefined) setInternalLightboxOpen(open);
    onLightboxOpenChange?.(open);
  }

  function showPrevious() {
    setIndex(currentIndex === 0 ? images.length - 1 : currentIndex - 1);
  }

  function showNext() {
    setIndex(currentIndex === images.length - 1 ? 0 : currentIndex + 1);
  }

  if (images.length === 0) {
    return (
      <div className="flex aspect-[4/3] items-center justify-center rounded-xl bg-muted text-muted-foreground sm:aspect-[2/1] lg:aspect-auto lg:h-96">
        No images available
      </div>
    );
  }

  if (variant === "detail") {
    return (
      <>
        <div className="min-w-0 lg:col-span-8">
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            className="block h-[260px] w-full overflow-hidden rounded-[16px] sm:h-[390px]"
            aria-label="Open room image gallery"
          >
            <img
              src={images[currentIndex]?.src ?? images[0].src}
              alt={images[currentIndex]?.alt ?? images[0].alt}
              className="h-full w-full object-cover"
            />
          </button>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {images.slice(0, 4).map((image, imageIndex) => (
              <button
                type="button"
                key={`${image.src}-${imageIndex}`}
                onClick={() => setIndex(imageIndex)}
                className={`h-20 overflow-hidden rounded-[10px] border-2 ${currentIndex === imageIndex ? "border-brand-primary" : "border-transparent"}`}
                aria-label={`View image ${imageIndex + 1}`}
              >
                <img src={image.src} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {isLightboxOpen && (
          <ModalShell aria-labelledby="room-gallery-title" onEscapeKeyDown={() => setLightboxOpen(false)}>
            <div className="relative flex h-full w-full items-center justify-center" onClick={() => setLightboxOpen(false)}>
              <h2 id="room-gallery-title" className="sr-only">{label} image gallery</h2>
              <button type="button" aria-label="Close gallery" onClick={(event) => { event.stopPropagation(); setLightboxOpen(false); }} className="absolute right-5 top-5 rounded-full bg-black/70 p-2 text-white hover:bg-black/80">
                <X aria-hidden="true" />
              </button>
              <button type="button" aria-label="Previous image" onClick={(event) => { event.stopPropagation(); showPrevious(); }} className="absolute left-4 rounded-full bg-black/70 p-2 text-white hover:bg-black/80">
                <ChevronLeft aria-hidden="true" />
              </button>
              <img src={images[currentIndex]?.src ?? images[0].src} alt={images[currentIndex]?.alt ?? images[0].alt} className="max-h-[85vh] max-w-[90vw] object-contain" onClick={(event) => event.stopPropagation()} />
              <button type="button" aria-label="Next image" onClick={(event) => { event.stopPropagation(); showNext(); }} className="absolute right-4 rounded-full bg-black/70 p-2 text-white hover:bg-black/80">
                <ChevronRight aria-hidden="true" />
              </button>
              <p className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-sm text-white" role="status" aria-live="polite">
                {currentIndex + 1} / {images.length}
              </p>
            </div>
          </ModalShell>
        )}
      </>
    );
  }

  return (
    <div role="region" aria-roledescription="carousel" aria-label={`${label} photo gallery`} className="space-y-4">
      <div className="group relative overflow-hidden rounded-xl bg-muted">
        <img
          src={images[currentIndex]?.src ?? images[0].src}
          alt={images[currentIndex]?.alt ?? `${label}, photo 1 of ${images.length}`}
          className="aspect-[4/3] w-full object-cover sm:aspect-[2/1] lg:aspect-auto lg:h-96"
        />
        {images.length > 1 && (
          <>
            <button type="button" onClick={showPrevious} aria-label={`Previous photo of ${label}`} className="absolute left-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white shadow-sm transition hover:bg-black/75 sm:left-4">
              <ChevronLeft size={22} aria-hidden="true" />
            </button>
            <button type="button" onClick={showNext} aria-label={`Next photo of ${label}`} className="absolute right-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white shadow-sm transition hover:bg-black/75 sm:right-4">
              <ChevronRight size={22} aria-hidden="true" />
            </button>
            <div role="status" aria-live="polite" className="absolute bottom-4 right-4 rounded-full bg-black/60 px-3 py-1 text-sm text-white">
              {currentIndex + 1} / {images.length}
            </div>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="flex justify-center gap-2">
          {images.map((image, imageIndex) => (
            <button
              key={`${image.src}-${imageIndex}`}
              type="button"
              onClick={() => setIndex(imageIndex)}
              aria-label={`Show photo ${imageIndex + 1} of ${label}`}
              aria-pressed={currentIndex === imageIndex}
              className={`h-2.5 rounded-full transition-all ${currentIndex === imageIndex ? "w-7 bg-brand-primary" : "w-2.5 bg-border hover:bg-input"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
