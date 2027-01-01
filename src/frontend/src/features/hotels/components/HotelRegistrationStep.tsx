import type { ChangeEvent } from "react";
import { Plus, Trash2 } from "lucide-react";

import FormField from "../../../shared/components/FormField";
import FormInput from "../../../shared/components/FormInput";
import { facilityOptions, hotelTypes } from "../constants/hotelProfileOptions";

export interface RegistrationForm {
  name: string;
  description: string;
  hotelType: string;
  starRating: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  city: string;
  country: string;
  facilities: string[];
  checkInTime: string;
  checkOutTime: string;
  cancellationPolicy: string;
  houseRules: string;
  imageUrls: string[];
}

interface HotelRegistrationStepProps {
  step: number;
  form: RegistrationForm;
  newImageUrl: string;
  saving: boolean;
  uploadingImages: boolean;
  onInputChange: (
    event: ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => void;
  onToggleFacility: (facility: string) => void;
  onImageFilesChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onImageUrlChange: (value: string) => void;
  onAddImage: () => void;
  onRemoveImage: (index: number) => void;
}

const inputClass = "field-control";
const labelClass = "mb-2 block text-xs font-medium text-foreground";

export default function HotelRegistrationStep({
  step,
  form,
  newImageUrl,
  saving,
  uploadingImages,
  onInputChange,
  onToggleFacility,
  onImageFilesChange,
  onImageUrlChange,
  onAddImage,
  onRemoveImage,
}: HotelRegistrationStepProps) {
  return (
    <>
      {step === 0 && (
        <div className="space-y-3">
          <FormField
            label="Hotel Name"
            htmlFor="registration-name"
            labelClassName={labelClass}
          >
            <FormInput
              id="registration-name"
              name="name"
              value={form.name}
              onChange={onInputChange}
              required
              maxLength={200}
              autoComplete="organization"
              className={inputClass}
            />
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField
              label="Hotel Type"
              htmlFor="registration-type"
              labelClassName={labelClass}
            >
              <select
                id="registration-type"
                name="hotelType"
                value={form.hotelType}
                onChange={onInputChange}
                required
                className={inputClass}
              >
                <option value="">Select a hotel type</option>
                {hotelTypes.map((hotelType) => (
                  <option key={hotelType} value={hotelType}>
                    {hotelType}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField
              label="Star Classification"
              htmlFor="registration-star-rating"
              labelClassName={labelClass}
            >
              <select
                id="registration-star-rating"
                name="starRating"
                value={form.starRating}
                onChange={onInputChange}
                required
                className={inputClass}
              >
                <option value="">Select star classification</option>
                {[1, 2, 3, 4, 5].map((rating) => (
                  <option key={rating} value={rating}>
                    {rating} {rating === 1 ? "Star" : "Stars"}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <FormField
            label="Hotel Description"
            htmlFor="registration-description"
            labelClassName={labelClass}
          >
            <textarea
              id="registration-description"
              name="description"
              value={form.description}
              onChange={onInputChange}
              maxLength={2000}
              rows={3}
              className="field-control min-h-20 resize-y py-2.5"
            />
          </FormField>

          <div className="grid gap-3 sm:grid-cols-2">
            <FormField
              label="Contact Email"
              htmlFor="registration-email"
              labelClassName={labelClass}
            >
              <FormInput
                id="registration-email"
                name="contactEmail"
                type="email"
                value={form.contactEmail}
                onChange={onInputChange}
                required
                maxLength={254}
                autoComplete="email"
                className={inputClass}
              />
            </FormField>
            <FormField
              label="Contact Phone"
              htmlFor="registration-phone"
              labelClassName={labelClass}
            >
              <FormInput
                id="registration-phone"
                name="contactPhone"
                type="tel"
                value={form.contactPhone}
                onChange={onInputChange}
                required
                maxLength={40}
                pattern="[+]?[0-9\s().-]{7,40}"
                autoComplete="tel"
                className={inputClass}
              />
            </FormField>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-3">
          <FormField
            label="Street Address"
            htmlFor="registration-address"
            labelClassName={labelClass}
          >
            <FormInput
              id="registration-address"
              name="address"
              value={form.address}
              onChange={onInputChange}
              required
              maxLength={300}
              autoComplete="street-address"
              className={inputClass}
            />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField
              label="City"
              htmlFor="registration-city"
              labelClassName={labelClass}
            >
              <FormInput
                id="registration-city"
                name="city"
                value={form.city}
                onChange={onInputChange}
                required
                maxLength={100}
                autoComplete="address-level2"
                className={inputClass}
              />
            </FormField>
            <FormField
              label="Country"
              htmlFor="registration-country"
              labelClassName={labelClass}
            >
              <FormInput
                id="registration-country"
                name="country"
                value={form.country}
                onChange={onInputChange}
                required
                maxLength={100}
                autoComplete="country-name"
                className={inputClass}
              />
            </FormField>
          </div>
        </div>
      )}

      {step === 2 && (
        <fieldset>
          <legend className="mb-3 text-xs font-medium text-foreground">
            Choose the facilities available at your property
          </legend>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {facilityOptions.map((facility) => (
              <label
                key={facility}
                className="flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm text-foreground hover:bg-background"
              >
                <input
                  type="checkbox"
                  checked={form.facilities.includes(facility)}
                  onChange={() => onToggleFacility(facility)}
                  className="h-4 w-4 rounded border-input accent-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                />
                {facility}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {step === 3 && (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField
              label="Check-in Time"
              htmlFor="registration-check-in"
              labelClassName={labelClass}
            >
              <FormInput
                id="registration-check-in"
                name="checkInTime"
                type="time"
                value={form.checkInTime}
                onChange={onInputChange}
                required
                className={inputClass}
              />
            </FormField>
            <FormField
              label="Check-out Time"
              htmlFor="registration-check-out"
              labelClassName={labelClass}
            >
              <FormInput
                id="registration-check-out"
                name="checkOutTime"
                type="time"
                value={form.checkOutTime}
                onChange={onInputChange}
                required
                className={inputClass}
              />
            </FormField>
          </div>
          <FormField
            label="Cancellation Policy"
            htmlFor="registration-cancellation"
            labelClassName={labelClass}
          >
            <select
              id="registration-cancellation"
              name="cancellationPolicy"
              value={form.cancellationPolicy}
              onChange={onInputChange}
              required
              className={inputClass}
            >
              <option value="">Select a policy</option>
              <option value="Flexible">Flexible</option>
              <option value="Moderate">Moderate</option>
              <option value="Strict">Strict</option>
            </select>
          </FormField>
          <FormField
            label="Additional House Rules"
            htmlFor="registration-house-rules"
            labelClassName={labelClass}
          >
            <textarea
              id="registration-house-rules"
              name="houseRules"
              value={form.houseRules}
              onChange={onInputChange}
              maxLength={2000}
              rows={4}
              className="field-control min-h-24 resize-y py-2.5"
              placeholder="Share any important property rules."
            />
          </FormField>
        </div>
      )}

      {step === 4 && (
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
                disabled={saving || uploadingImages || form.imageUrls.length >= 10}
                className="block w-full text-xs text-muted-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-brand-subtle file:px-4 file:py-2 file:text-xs file:font-semibold file:text-brand-accent-text hover:file:bg-brand-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60"
              />
              {uploadingImages && (
                <span role="status" className="text-xs text-muted-foreground">
                  Uploading images...
                </span>
              )}
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              JPG, PNG, or WebP, up to 5 MB each. Add up to 10 images.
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
                maxLength={2048}
                placeholder="https://example.com/property.jpg"
                className={inputClass}
              />
              <button
                type="button"
                onClick={onAddImage}
                className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-border px-4 text-xs font-semibold text-foreground hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:hover:text-red-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
      )}

      {step === 5 && (
        <div className="space-y-4">
          <ReviewSection title="Basic Information">
            <ReviewRow label="Hotel Name" value={form.name} />
            <ReviewRow label="Hotel Type" value={form.hotelType} />
            <ReviewRow
              label="Star Classification"
              value={form.starRating ? `${form.starRating} Stars` : ""}
            />
            <ReviewRow label="Description" value={form.description} />
            <ReviewRow label="Contact Email" value={form.contactEmail} />
            <ReviewRow label="Contact Phone" value={form.contactPhone} />
          </ReviewSection>
          <ReviewSection title="Location">
            <ReviewRow label="Address" value={form.address} />
            <ReviewRow label="City" value={form.city} />
            <ReviewRow label="Country" value={form.country} />
          </ReviewSection>
          <ReviewSection title="Facilities & Policies">
            <ReviewRow label="Facilities" value={form.facilities.join(", ")} />
            <ReviewRow label="Check-in" value={form.checkInTime} />
            <ReviewRow label="Check-out" value={form.checkOutTime} />
            <ReviewRow
              label="Cancellation Policy"
              value={form.cancellationPolicy}
            />
            <ReviewRow label="House Rules" value={form.houseRules} />
          </ReviewSection>
          <ReviewSection title="Images">
            <ReviewRow
              label="Uploaded image URLs"
              value={`${form.imageUrls.length} ${form.imageUrls.length === 1 ? "image" : "images"}`}
            />
          </ReviewSection>
          <p className="rounded-lg bg-brand-subtle px-4 py-3 text-xs leading-5 text-brand-accent-text">
            Submitting sends this registration to the Rezerv administration
            team. Your property will not be published until it is approved.
          </p>
        </div>
      )}
    </>
  );
}

function ReviewSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-border p-3">
      <h3 className="mb-2 text-xs font-semibold text-foreground">{title}</h3>
      <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-2">{children}</dl>
    </section>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="break-words text-xs font-medium text-foreground">
        {value || "Not provided"}
      </dd>
    </div>
  );
}
