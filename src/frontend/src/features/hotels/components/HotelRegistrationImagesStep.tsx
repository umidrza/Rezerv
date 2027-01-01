import type { ChangeEvent } from "react";
import { Plus, Trash2 } from "lucide-react";

import FormField from "../../../shared/components/FormField";
import FormInput from "../../../shared/components/FormInput";
import { MAX_HOTEL_REGISTRATION_IMAGES } from "../constants/hotelRegistration";
import type { RegistrationForm } from "../types/hotelRegistration";

interface HotelRegistrationImagesStepProps {
  form: RegistrationForm;
  newImageUrl: string;
  saving: boolean;
  uploadingImages: boolean;
  onImageFilesChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onImageUrlChange: (value: string) => void;
  onAddImage: () => void;
  onRemoveImage: (index: number) => void;
}

const labelClass = "mb-2 block text-xs font-medium text-foreground";

export default function HotelRegistrationImagesStep({
  form,
  newImageUrl,
  saving,
  uploadingImages,
  onImageFilesChange,
  onImageUrlChange,
  onAddImage,
  onRemoveImage,
}: HotelRegistrationImagesStepProps) {
  const isBusy = saving || uploadingImages;
  const hasReachedImageLimit =
    form.imageUrls.length >= MAX_HOTEL_REGISTRATION_IMAGES;
  const remainingSlots = Math.max(
    0,
    MAX_HOTEL_REGISTRATION_IMAGES - form.imageUrls.length,
  );
  const imageLimitMessage = hasReachedImageLimit
    ? `Maximum of ${MAX_HOTEL_REGISTRATION_IMAGES} images reached.`
    : `${remainingSlots} of ${MAX_HOTEL_REGISTRATION_IMAGES} image slots remaining.`;

  return (
    <div className="space-y-4">
      <FormField
        label="Upload from device"
        htmlFor="registration-image-file"
        labelClassName={labelClass}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            id="registration-image-file"
            type="file"
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            multiple
            onChange={onImageFilesChange}
            disabled={isBusy || hasReachedImageLimit}
            className="block w-full text-xs text-muted-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-brand-subtle file:px-4 file:py-2 file:text-xs file:font-semibold file:text-brand-accent-text hover:file:bg-brand-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60"
          />
          {uploadingImages && (
            <span role="status" className="text-xs text-muted-foreground">
              Uploading images...
            </span>
          )}
        </div>
        <p aria-live="polite" className="mt-1 text-[11px] text-muted-foreground">
          JPG, PNG, or WebP, up to 5 MB each. {imageLimitMessage}
        </p>
      </FormField>
      <FormField
        label="Or add an image URL"
        htmlFor="registration-image-url"
        labelClassName={labelClass}
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <FormInput
            id="registration-image-url"
            type="url"
            value={newImageUrl}
            onChange={(event) => onImageUrlChange(event.target.value)}
            disabled={isBusy || hasReachedImageLimit}
            maxLength={2048}
            placeholder="https://example.com/property.jpg"
            className="field-control"
          />
          <button
            type="button"
            onClick={onAddImage}
            disabled={isBusy || hasReachedImageLimit}
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-border px-4 text-xs font-semibold text-foreground hover:bg-background disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Plus size={15} /> Add Image
          </button>
        </div>
      </FormField>
      {form.imageUrls.length > 0 ? (
        <ul className="space-y-2" aria-label="Property image URLs">
          {form.imageUrls.map((imageUrl, index) => (
            <li
              key={`${imageUrl}-${index}`}
              className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2"
            >
              <span className="min-w-0 truncate text-xs text-muted-foreground">
                {index === 0 ? "Primary image — " : `Image ${index + 1} — `}
                {imageUrl}
              </span>
              <button
                type="button"
                onClick={() => onRemoveImage(index)}
                aria-label={`Remove image ${index + 1}`}
                disabled={isBusy}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-lg border border-dashed border-input p-5 text-center text-xs text-muted-foreground">
          No images added yet. Upload from your device or add a public image URL.
        </p>
      )}
    </div>
  );
}
