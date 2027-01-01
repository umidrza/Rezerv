import type { ChangeEvent } from "react";

import FormField from "../../../shared/components/FormField";
import FormInput from "../../../shared/components/FormInput";
import { facilityOptions, hotelTypes } from "../constants/hotelProfileOptions";
import HotelRegistrationImagesStep from "./HotelRegistrationImagesStep";
import HotelRegistrationReviewStep from "./HotelRegistrationReviewStep";
import type { RegistrationForm } from "../types/hotelRegistration";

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
        <HotelRegistrationImagesStep
          form={form}
          newImageUrl={newImageUrl}
          saving={saving}
          uploadingImages={uploadingImages}
          onImageFilesChange={onImageFilesChange}
          onImageUrlChange={onImageUrlChange}
          onAddImage={onAddImage}
          onRemoveImage={onRemoveImage}
        />
      )}

      {step === 5 && <HotelRegistrationReviewStep form={form} />}
    </>
  );
}
