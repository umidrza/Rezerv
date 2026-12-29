import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import FormField from "../../../shared/components/FormField";
import FormInput from "../../../shared/components/FormInput";
import SuccessMessage from "../../../shared/components/SuccessMessage";
import HotelImagesManager from "../components/HotelImagesManager";
import { facilityOptions, hotelTypes } from "../constants/hotelProfileOptions";
import type { Hotel, UpdateHotelRequest } from "../types/hotel";

const tabs = [
  { id: "general", label: "General Information" },
  { id: "location", label: "Location" },
  { id: "contact", label: "Contact Info" },
  { id: "seo", label: "SEO & Public Info" },
  { id: "facilities", label: "Facilities" },
  { id: "policies", label: "Policies" },
  { id: "images", label: "Images" },
] as const;

type HotelEditTab = (typeof tabs)[number]["id"];

interface HotelEditPageProps {
  hotel: Hotel;
  saving: boolean;
  error: string;
  success: string;
  onCancel: () => void;
  onSave: (hotelId: string, form: UpdateHotelRequest) => Promise<void>;
}

function getInitialForm(hotel: Hotel): UpdateHotelRequest {
  return {
    name: hotel.name,
    description: hotel.description,
    address: hotel.address,
    city: hotel.city,
    country: hotel.country,
    starRating: hotel.starRating,
    hotelType: hotel.hotelType,
    contactEmail: hotel.contactEmail,
    contactPhone: hotel.contactPhone,
    seoTitle: hotel.seoTitle || hotel.name,
    seoDescription: hotel.seoDescription || hotel.description,
    checkInTime: hotel.checkInTime,
    checkOutTime: hotel.checkOutTime,
    cancellationPolicy: hotel.cancellationPolicy,
    houseRules: hotel.houseRules,
    facilities: hotel.facilities,
  };
}

function formatUpdatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Last updated date unavailable";

  return `Last updated ${new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date)}`;
}

export default function HotelEditPage({
  hotel,
  saving,
  error,
  success,
  onCancel,
  onSave,
}: HotelEditPageProps) {
  const [form, setForm] = useState<UpdateHotelRequest>(() =>
    getInitialForm(hotel),
  );
  const [activeTab, setActiveTab] = useState<HotelEditTab>("general");
  const inputClass = "field-control";
  const labelClass = "mb-2 block text-xs font-medium text-foreground";

  function updateField<K extends keyof UpdateHotelRequest>(
    field: K,
    value: UpdateHotelRequest[K],
  ) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function handleTextChange(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) {
    const value = event.currentTarget.value;
    switch (event.currentTarget.name) {
      case "name":
        updateField("name", value);
        break;
      case "description":
        updateField("description", value);
        break;
      case "contactEmail":
        updateField("contactEmail", value);
        break;
      case "contactPhone":
        updateField("contactPhone", value);
        break;
      case "seoTitle":
        updateField("seoTitle", value);
        break;
      case "seoDescription":
        updateField("seoDescription", value);
        break;
      case "address":
        updateField("address", value);
        break;
      case "city":
        updateField("city", value);
        break;
      case "country":
        updateField("country", value);
        break;
      case "checkInTime":
        updateField("checkInTime", value);
        break;
      case "checkOutTime":
        updateField("checkOutTime", value);
        break;
      case "houseRules":
        updateField("houseRules", value);
        break;
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await onSave(hotel.id, form);
    } catch {
      // The parent exposes the save error while keeping this editor open.
    }
  }

  function toggleFacility(facility: string) {
    const facilities = form.facilities.includes(facility)
      ? form.facilities.filter((item) => item !== facility)
      : [...form.facilities, facility];
    updateField("facilities", facilities);
  }

  const displayedFacilityOptions = [
    ...facilityOptions,
    ...form.facilities.filter((item) => !facilityOptions.includes(item)),
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-background py-6 sm:py-8">
      <div className="page-container">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Edit Hotel
              </h1>
              <span
                className={`rounded-full px-2.5 py-1 text-[10px] font-se  mibold ${
                  hotel.isActive
                    ? "bg-green-50 dark:bg-green-950 text-green-800 dark:text-green-200"
                    : "bg-surface-hover text-muted-foreground"
                }`}
              >
                {hotel.isActive ? "Active" : "Inactive"}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {hotel.name} · {formatUpdatedAt(hotel.updatedAt)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={saving}
              className="min-h-10 rounded-lg border border-input bg-card px-4 text-xs font-semibold text-foreground hover:bg-background disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="hotel-edit-form"
              disabled={saving}
              className="min-h-10 rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-4 text-xs font-semibold text-white hover:bg-brand-primary-dark disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>

        <nav
          aria-label="Hotel edit sections"
          role="tablist"
          className="mb-4 flex gap-1.5 overflow-x-auto pb-2"
        >
          {tabs.map((tab, index) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`hotel-edit-tab-${tab.id}`}
                aria-controls="hotel-edit-panel"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border px-3 text-[11px] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                  isActive
                    ? "border-brand-primary bg-brand-primary dark:text-brand-primary-foreground text-white"
                    : "border-input bg-card text-foreground hover:bg-background"
                }`}
              >
                {tab.label}
                {index > 3 && <ArrowRight size={12} aria-hidden="true" />}
              </button>
            );
          })}
        </nav>

        <form
          id="hotel-edit-form"
          onSubmit={(event) => void handleSubmit(event)}
        >
          <section
            id="hotel-edit-panel"
            role="tabpanel"
            aria-labelledby={`hotel-edit-tab-${activeTab}`}
            className="rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-6"
          >
            {error && (
              <ErrorMessage
                message={error}
                className="mb-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 px-4 py-3 text-sm text-red-600 dark:text-red-300"
              />
            )}
            {success && (
              <SuccessMessage
                message={success}
                className="mb-4 rounded-lg bg-green-50 dark:bg-green-950 px-4 py-3 text-sm text-green-700 dark:text-green-200"
              />
            )}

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
                      onChange={handleTextChange}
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
                          updateField("hotelType", event.currentTarget.value)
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
                          updateField(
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
                      onChange={handleTextChange}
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
                      onChange={handleTextChange}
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
                        onChange={handleTextChange}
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
                        onChange={handleTextChange}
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
                      onChange={handleTextChange}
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
                      onChange={handleTextChange}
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
                      onChange={handleTextChange}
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
                      onChange={handleTextChange}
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
                  <legend className="sr-only">
                    Available hotel facilities
                  </legend>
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
                        onChange={handleTextChange}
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
                        onChange={handleTextChange}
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
                        updateField(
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
                      onChange={handleTextChange}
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
          </section>
        </form>
      </div>
    </div>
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
