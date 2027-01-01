import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import SuccessMessage from "../../../shared/components/SuccessMessage";
import HotelEditFormSections from "../components/HotelEditFormSections";
import HotelEditTabs, { type HotelEditTab } from "../components/HotelEditTabs";
import type { Hotel, UpdateHotelRequest } from "../types/hotel";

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

        <HotelEditTabs activeTab={activeTab} onChange={setActiveTab} />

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

            <HotelEditFormSections
              activeTab={activeTab}
              hotel={hotel}
              form={form}
              onTextChange={handleTextChange}
              onFieldChange={updateField}
            />
          </section>
        </form>
      </div>
    </div>
  );
}
