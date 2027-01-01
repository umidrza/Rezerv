import type { ChangeEvent } from "react";
import FormField from "../../../shared/components/FormField";
import FormInput from "../../../shared/components/FormInput";
import HotelImagesManager from "./HotelImagesManager";
import { facilityOptions, hotelTypes } from "../constants/hotelProfileOptions";
import type { Hotel, UpdateHotelRequest } from "../types/hotel";
import type { HotelEditTab } from "./HotelEditTabs";

export default function HotelEditFormSections({
  activeTab,
  hotel,
  form,
  onTextChange,
  onFieldChange,
}: {
  activeTab: HotelEditTab;
  hotel: Hotel;
  form: UpdateHotelRequest;
  onTextChange: (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => void;
  onFieldChange: <K extends keyof UpdateHotelRequest>(
    field: K,
    value: UpdateHotelRequest[K],
  ) => void;
}) {
  const inputClass = "field-control";
  const labelClass = "mb-2 block text-xs font-medium text-foreground";
  const displayedFacilityOptions = [
    ...facilityOptions,
    ...form.facilities.filter((item) => !facilityOptions.includes(item)),
  ];

  function toggleFacility(facility: string) {
    const facilities = form.facilities.includes(facility)
      ? form.facilities.filter((item) => item !== facility)
      : [...form.facilities, facility];
    onFieldChange("facilities", facilities);
  }

  return (
    <>
      {activeTab === "general" && (
        <div>
          <SectionHeading
            title="General Information"
            description="Core title, property classification, and public overview shown on Rezerv."
          />
          <div className="space-y-4">
            <FormField
              label="Hotel Name"
              htmlFor="edit-hotel-name"
              labelClassName={labelClass}
            >
              <FormInput
                id="edit-hotel-name"
                name="name"
                value={form.name}
                onChange={onTextChange}
                maxLength={200}
                required
                className={inputClass}
              />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Property Type"
                htmlFor="edit-hotel-type"
                labelClassName={labelClass}
              >
                <select
                  id="edit-hotel-type"
                  value={form.hotelType}
                  onChange={(event) =>
                    onFieldChange("hotelType", event.currentTarget.value)
                  }
                  className={inputClass}
                >
                  {[...new Set([...hotelTypes, form.hotelType])].map(
                    (hotelType) => (
                      <option key={hotelType} value={hotelType}>
                        {hotelType}
                      </option>
                    ),
                  )}
                </select>
              </FormField>
              <FormField
                label="Star Classification"
                htmlFor="edit-hotel-rating"
                labelClassName={labelClass}
              >
                <select
                  id="edit-hotel-rating"
                  value={form.starRating}
                  onChange={(event) =>
                    onFieldChange(
                      "starRating",
                      Number(event.currentTarget.value),
                    )
                  }
                  className={inputClass}
                >
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <option key={rating} value={rating}>
                      {rating} {rating === 1 ? "Star" : "Stars"}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>
            <FormField
              label="Public Description"
              htmlFor="edit-hotel-description"
              labelClassName={labelClass}
            >
              <textarea
                id="edit-hotel-description"
                name="description"
                value={form.description}
                onChange={onTextChange}
                rows={4}
                maxLength={2000}
                className="field-control min-h-24 resize-y py-2.5"
              />
            </FormField>
          </div>
        </div>
      )}

      {activeTab === "location" && (
        <div>
          <SectionHeading
            title="Location"
            description="Set the address guests will see when finding your property."
          />
          <div className="space-y-4">
            <FormField
              label="Street Address"
              htmlFor="edit-hotel-address"
              labelClassName={labelClass}
            >
              <FormInput
                id="edit-hotel-address"
                name="address"
                value={form.address}
                onChange={onTextChange}
                maxLength={300}
                required
                className={inputClass}
              />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="City"
                htmlFor="edit-hotel-city"
                labelClassName={labelClass}
              >
                <FormInput
                  id="edit-hotel-city"
                  name="city"
                  value={form.city}
                  onChange={onTextChange}
                  maxLength={100}
                  required
                  className={inputClass}
                />
              </FormField>
              <FormField
                label="Country"
                htmlFor="edit-hotel-country"
                labelClassName={labelClass}
              >
                <FormInput
                  id="edit-hotel-country"
                  name="country"
                  value={form.country}
                  onChange={onTextChange}
                  maxLength={100}
                  required
                  className={inputClass}
                />
              </FormField>
            </div>
          </div>
        </div>
      )}

      {activeTab === "contact" && (
        <div>
          <SectionHeading
            title="Contact Information"
            description="Provide the contact details guests can use to reach your hotel."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Contact Email"
              htmlFor="edit-hotel-email"
              labelClassName={labelClass}
            >
              <FormInput
                id="edit-hotel-email"
                name="contactEmail"
                type="email"
                value={form.contactEmail}
                onChange={onTextChange}
                maxLength={254}
                className={inputClass}
              />
            </FormField>
            <FormField
              label="Contact Phone"
              htmlFor="edit-hotel-phone"
              labelClassName={labelClass}
            >
              <FormInput
                id="edit-hotel-phone"
                name="contactPhone"
                type="tel"
                value={form.contactPhone}
                onChange={onTextChange}
                maxLength={40}
                className={inputClass}
              />
            </FormField>
          </div>
        </div>
      )}

      {activeTab === "seo" && (
        <div>
          <SectionHeading
            title="SEO & Public Information"
            description="Control how your property appears in search results and public listings."
          />
          <div className="space-y-4">
            <FormField
              label="Search Title"
              htmlFor="edit-hotel-seo-title"
              labelClassName={labelClass}
            >
              <FormInput
                id="edit-hotel-seo-title"
                name="seoTitle"
                value={form.seoTitle}
                onChange={onTextChange}
                maxLength={200}
                className={inputClass}
              />
            </FormField>
            <FormField
              label="Meta Description"
              htmlFor="edit-hotel-seo-description"
              labelClassName={labelClass}
            >
              <textarea
                id="edit-hotel-seo-description"
                name="seoDescription"
                value={form.seoDescription}
                onChange={onTextChange}
                rows={4}
                maxLength={500}
                className="field-control min-h-24 resize-y py-2.5"
              />
            </FormField>
          </div>
        </div>
      )}

      {activeTab === "facilities" && (
        <div>
          <SectionHeading
            title="Facilities"
            description="Select the amenities available to guests at this property."
          />
          <fieldset>
            <legend className="sr-only">Available hotel facilities</legend>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {displayedFacilityOptions.map((facility) => (
                <label
                  key={facility}
                  className="flex min-h-11 items-center gap-3 rounded-lg border border-border px-3 text-xs text-foreground hover:bg-background"
                >
                  <input
                    type="checkbox"
                    checked={form.facilities.includes(facility)}
                    onChange={() => toggleFacility(facility)}
                    className="h-4 w-4 rounded border-input accent-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  />
                  {facility}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      )}

      {activeTab === "policies" && (
        <div>
          <SectionHeading
            title="Policies"
            description="Tell guests when they can check in and what rules apply to their stay."
          />
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Check-in Time"
                htmlFor="edit-hotel-check-in"
                labelClassName={labelClass}
              >
                <FormInput
                  id="edit-hotel-check-in"
                  name="checkInTime"
                  type="time"
                  value={form.checkInTime}
                  onChange={onTextChange}
                  className={inputClass}
                />
              </FormField>
              <FormField
                label="Check-out Time"
                htmlFor="edit-hotel-check-out"
                labelClassName={labelClass}
              >
                <FormInput
                  id="edit-hotel-check-out"
                  name="checkOutTime"
                  type="time"
                  value={form.checkOutTime}
                  onChange={onTextChange}
                  className={inputClass}
                />
              </FormField>
            </div>
            <FormField
              label="Cancellation Policy"
              htmlFor="edit-hotel-cancellation"
              labelClassName={labelClass}
            >
              <select
                id="edit-hotel-cancellation"
                value={form.cancellationPolicy}
                onChange={(event) =>
                  onFieldChange(
                    "cancellationPolicy",
                    event.currentTarget.value,
                  )
                }
                className={inputClass}
              >
                <option value="">Select a policy</option>
                <option value="Flexible">Flexible</option>
                <option value="Moderate">Moderate</option>
                <option value="Strict">Strict</option>
              </select>
            </FormField>
            <FormField
              label="House Rules"
              htmlFor="edit-hotel-house-rules"
              labelClassName={labelClass}
            >
              <textarea
                id="edit-hotel-house-rules"
                name="houseRules"
                value={form.houseRules}
                onChange={onTextChange}
                rows={4}
                maxLength={2000}
                className="field-control min-h-24 resize-y py-2.5"
              />
            </FormField>
          </div>
        </div>
      )}

      {activeTab === "images" && (
        <div>
          <SectionHeading
            title="Images"
            description="Upload property images and choose which one appears as the primary photo."
          />
          <HotelImagesManager
            hotelId={hotel.id}
            hotelName={hotel.name}
            primaryImageId={hotel.primaryImageId}
          />
        </div>
      )}
    </>
  );
}

function SectionHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="mb-4 border-b border-border pb-3">
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
    </div>
  );
}
