import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { ArrowLeft, ArrowRight, Check, Plus, Trash2 } from "lucide-react";
import FormField from "../../../shared/components/FormField";
import FormInput from "../../../shared/components/FormInput";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import SuccessMessage from "../../../shared/components/SuccessMessage";
import LoadingState from "../../../shared/components/LoadingState";
import { routes } from "../../../shared/routing/routes";
import { validateImageFiles } from "../utils/imageValidation";
import {
  getMyHotelRegistration,
  saveHotelRegistrationDraft,
  submitHotelRegistration,
  uploadHotelRegistrationImage,
} from "../api/hotelRegistrationService";
import { facilityOptions, hotelTypes } from "../constants/hotelProfileOptions";
import type {
  HotelRegistration,
  HotelRegistrationData,
} from "../types/hotelRegistration";

const steps = [
  "Basic Info",
  "Location",
  "Facilities",
  "Policies",
  "Images",
  "Review",
] as const;

interface RegistrationForm {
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

const emptyForm: RegistrationForm = {
  name: "",
  description: "",
  hotelType: "",
  starRating: "",
  contactEmail: "",
  contactPhone: "",
  address: "",
  city: "",
  country: "",
  facilities: [],
  checkInTime: "",
  checkOutTime: "",
  cancellationPolicy: "",
  houseRules: "",
  imageUrls: [],
};

const inputClass = "field-control";
const labelClass = "mb-2 block text-xs font-medium text-foreground";
const cardClass =
  "rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-6";

function toForm(data: HotelRegistrationData): RegistrationForm {
  return {
    name: data.name ?? "",
    description: data.description ?? "",
    hotelType: data.hotelType ?? "",
    starRating: data.starRating?.toString() ?? "",
    contactEmail: data.contactEmail ?? "",
    contactPhone: data.contactPhone ?? "",
    address: data.address ?? "",
    city: data.city ?? "",
    country: data.country ?? "",
    facilities: data.facilities ?? [],
    checkInTime: data.checkInTime ?? "",
    checkOutTime: data.checkOutTime ?? "",
    cancellationPolicy: data.cancellationPolicy ?? "",
    houseRules: data.houseRules ?? "",
    imageUrls: data.imageUrls ?? [],
  };
}

function toData(form: RegistrationForm): HotelRegistrationData {
  return {
    name: form.name,
    description: form.description,
    hotelType: form.hotelType,
    starRating: form.starRating ? Number(form.starRating) : null,
    contactEmail: form.contactEmail,
    contactPhone: form.contactPhone,
    address: form.address,
    city: form.city,
    country: form.country,
    facilities: form.facilities,
    checkInTime: form.checkInTime,
    checkOutTime: form.checkOutTime,
    cancellationPolicy: form.cancellationPolicy,
    houseRules: form.houseRules,
    imageUrls: form.imageUrls,
  };
}

export default function NewHotelRegistrationPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const draftId = useMemo(
    () => new URLSearchParams(location.search).get("draftId"),
    [location.search],
  );
  const panelRef = useRef<HTMLElement>(null);
  const [form, setForm] = useState<RegistrationForm>(emptyForm);
  const [step, setStep] = useState(0);
  const [registrationId, setRegistrationId] = useState<string | undefined>(
    draftId ?? undefined,
  );
  const [adminNotes, setAdminNotes] = useState("");
  const [loading, setLoading] = useState(Boolean(draftId));
  const [saving, setSaving] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [newImageUrl, setNewImageUrl] = useState("");

  useEffect(() => {
    if (!draftId) return;

    const controller = new AbortController();

    void getMyHotelRegistration(draftId, controller.signal)
      .then((registration) => {
        setError("");
        setRegistrationId(registration.id);
        setForm(toForm(registration.data));
        setAdminNotes(registration.status === "Rejected"
          ? registration.adminNotes ?? ""
          : "");
        if (registration.status !== "Draft" && registration.status !== "Rejected") {
          setError("This registration is no longer editable.");
        }
      })
      .catch((loadError: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Unable to load this registration draft.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [draftId]);

  function updateField<K extends keyof RegistrationForm>(
    field: K,
    value: RegistrationForm[K],
  ) {
    setForm((current) => ({ ...current, [field]: value }));
    setError("");
    setSuccess("");
  }

  function handleInputChange(
    event: ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) {
    const { name, value } = event.target;
    if (name === "starRating") {
      updateField("starRating", value);
      return;
    }
    switch (name) {
      case "name":
        updateField("name", value);
        break;
      case "description":
        updateField("description", value);
        break;
      case "hotelType":
        updateField("hotelType", value);
        break;
      case "contactEmail":
        updateField("contactEmail", value);
        break;
      case "contactPhone":
        updateField("contactPhone", value);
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
      case "cancellationPolicy":
        updateField("cancellationPolicy", value);
        break;
      case "houseRules":
        updateField("houseRules", value);
        break;
    }
  }

  function validateCompleteForm(): boolean {
    const basicInfoIsComplete =
      form.name.trim() &&
      form.hotelType &&
      form.starRating &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail) &&
      /^\+?[0-9\s().-]{7,40}$/.test(form.contactPhone.trim());
    if (!basicInfoIsComplete) {
      setStep(0);
      setError("Complete the required basic information before submitting.");
      return false;
    }

    if (!form.address.trim() || !form.city.trim() || !form.country.trim()) {
      setStep(1);
      setError("Complete the required property location before submitting.");
      return false;
    }

    if (!form.checkInTime || !form.checkOutTime || !form.cancellationPolicy) {
      setStep(3);
      setError("Complete the required policies before submitting.");
      return false;
    }

    const invalidImageUrl = form.imageUrls.some((value) => {
      if (/^\/uploads\/hotels\/[0-9a-f]{32}\.(?:jpe?g|png|webp)$/i.test(value)) {
        return false;
      }
      try {
        const url = new URL(value);
        return url.protocol !== "http:" && url.protocol !== "https:";
      } catch {
        return true;
      }
    });
    if (invalidImageUrl) {
      setStep(4);
      setError("Each image must use a valid HTTP or HTTPS URL.");
      return false;
    }

    return true;
  }

  function validateCurrentStep(): boolean {
    setError("");
    const controls = panelRef.current?.querySelectorAll<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >("input, select, textarea");
    if (!controls) return false;

    for (const control of controls) {
      if (!control.checkValidity()) {
        control.reportValidity();
        setError("Complete the required fields in this step before continuing.");
        return false;
      }
    }
    return true;
  }

  async function persistDraft(showSuccess: boolean): Promise<HotelRegistration | null> {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const registration = await saveHotelRegistrationDraft(
        toData(form),
        registrationId,
      );
      setRegistrationId(registration.id);
      if (!draftId) {
        navigate(`${routes.newHotel}?draftId=${encodeURIComponent(registration.id)}`, {
          replace: true,
        });
      }
      if (showSuccess) setSuccess("Draft saved.");
      return registration;
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save the registration draft.",
      );
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function handleNext() {
    if (!validateCurrentStep()) return;
    const registration = await persistDraft(false);
    if (registration) {
      setStep((current) => Math.min(current + 1, steps.length - 1));
      setSuccess("");
    }
  }

  async function handleSubmitForReview() {
    if (!validateCurrentStep()) return;
    if (!validateCompleteForm()) return;
    const registration = await persistDraft(false);
    if (!registration) return;

    setSaving(true);
    setError("");
    try {
      await submitHotelRegistration(registration.id);
      navigate(routes.myHotels, {
        replace: true,
        state: { success: "Your hotel registration was submitted for review." },
      });
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Unable to submit the registration for review.",
      );
    } finally {
      setSaving(false);
    }
  }

  function addImage() {
    const value = newImageUrl.trim();
    if (!value) return;
    const input = panelRef.current?.querySelector<HTMLInputElement>(
      "#registration-image-url",
    );
    if (!input || !input.checkValidity()) {
      input?.reportValidity();
      return;
    }
    try {
      const url = new URL(value);
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        setError("Image URLs must use HTTP or HTTPS.");
        return;
      }
    } catch {
      setError("Enter a valid image URL.");
      return;
    }
    if (form.imageUrls.length >= 10) {
      setError("You can add up to 10 image URLs.");
      return;
    }
    updateField("imageUrls", [...form.imageUrls, value]);
    setNewImageUrl("");
    setError("");
  }

  async function handleImageFilesChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (files.length === 0) return;

    const remainingSlots = 10 - form.imageUrls.length;
    if (files.length > remainingSlots) {
      setError(`You can add up to ${remainingSlots} more images.`);
      return;
    }

    const validationError = validateImageFiles(files);
    if (validationError) {
      setError(validationError);
      return;
    }

    setUploadingImages(true);
    setError("");
    setSuccess("");

    try {
      const registration = await persistDraft(false);
      if (!registration) return;

      for (const file of files) {
        const uploaded = await uploadHotelRegistrationImage(
          registration.id,
          file,
        );
        setForm((current) => ({
          ...current,
          imageUrls: [...current.imageUrls, uploaded.imageUrl],
        }));
      }

      setSuccess(`${files.length} ${files.length === 1 ? "image" : "images"} uploaded.`);
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Unable to upload the selected image.",
      );
    } finally {
      setUploadingImages(false);
    }
  }

  function toggleFacility(facility: string) {
    const facilities = form.facilities.includes(facility)
      ? form.facilities.filter((item) => item !== facility)
      : [...form.facilities, facility];
    updateField("facilities", facilities);
  }

  if (loading) {
    return <LoadingState message="Loading registration draft..." />;
  }

  const currentStepTitle = [
    "Basic Information",
    "Location Details",
    "Facilities",
    "Policies",
    "Property Images",
    "Review & Submit",
  ][step];

  return (
    <div className="page-container">
      <header className="mb-5">
        <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-primary">
          Property management
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Add New Hotel
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Complete the steps below to register your property on Rezerv.
        </p>
      </header>

      <ol
        aria-label="Hotel registration progress"
        className="mb-4 grid grid-cols-2 gap-2 rounded-xl border border-border bg-card p-2 sm:grid-cols-3 lg:grid-cols-6"
      >
        {steps.map((label, index) => {
          const isCurrent = index === step;
          const isComplete = index < step;
          return (
            <li key={label}>
              <button
                type="button"
                onClick={() => index < step && setStep(index)}
                aria-current={isCurrent ? "step" : undefined}
                aria-label={`Step ${index + 1}: ${label}${isComplete ? ", completed" : ""}`}
                disabled={index >= step}
                className={`flex h-9 w-full items-center gap-2 rounded-lg px-2 text-left text-[11px] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                  isCurrent
                    ? "bg-brand-subtle text-brand-accent-text"
                    : isComplete
                      ? "bg-surface-hover text-muted-foreground"
                      : "bg-background text-muted-foreground"
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] ${
                    isCurrent
                      ? "border-brand-primary bg-brand-primary dark:text-brand-primary-foreground text-white"
                      : isComplete
                        ? "border-input bg-card text-muted-foreground"
                        : "border-input bg-card text-muted-foreground"
                  }`}
                >
                  {isComplete ? <Check size={12} /> : index + 1}
                </span>
                <span className="truncate">{label}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {error && (
        <div className="mb-4" role="alert">
          <ErrorMessage
            message={error}
            className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 px-4 py-3 text-sm text-red-600 dark:text-red-300"
          />
        </div>
      )}
      {success && (
        <SuccessMessage
          message={success}
          className="mb-4 rounded-lg border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950 px-4 py-3 text-sm text-green-700 dark:text-green-200"
        />
      )}
      {adminNotes && (
        <div className="mb-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 px-4 py-3">
          <p className="text-sm font-semibold text-red-700 dark:text-red-200">
            Admin feedback on your previous submission
          </p>
          <p className="mt-1 text-sm text-red-600 dark:text-red-300">{adminNotes}</p>
        </div>
      )}

      <section ref={panelRef} className={cardClass} aria-labelledby="registration-step-title">
        <div className="mb-4 border-b border-border pb-3">
          <h2
            id="registration-step-title"
            className="text-base font-semibold text-foreground"
          >
            Step {step + 1}: {currentStepTitle}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {[
              "Core property identity and official contact details.",
              "Where guests can find your property.",
              "Select the amenities available to your guests.",
              "Set the important policies guests should know.",
              "Add property photos using publicly accessible image URLs.",
              "Check your details before sending the registration for review.",
            ][step]}
          </p>
        </div>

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
                onChange={handleInputChange}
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
                  onChange={handleInputChange}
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
                  onChange={handleInputChange}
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
                onChange={handleInputChange}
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
                  onChange={handleInputChange}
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
                  onChange={handleInputChange}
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
                onChange={handleInputChange}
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
                  onChange={handleInputChange}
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
                  onChange={handleInputChange}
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
                    onChange={() => toggleFacility(facility)}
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
                  onChange={handleInputChange}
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
                  onChange={handleInputChange}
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
                onChange={handleInputChange}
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
                onChange={handleInputChange}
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
                  onChange={(event) => void handleImageFilesChange(event)}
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
                  onChange={(event) => setNewImageUrl(event.target.value)}
                  maxLength={2048}
                  placeholder="https://example.com/property.jpg"
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={addImage}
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
                      onClick={() =>
                        updateField(
                          "imageUrls",
                          form.imageUrls.filter((_, itemIndex) => itemIndex !== index),
                        )
                      }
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
              <ReviewRow label="Cancellation Policy" value={form.cancellationPolicy} />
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
      </section>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={step === 0 || saving || uploadingImages}
          onClick={() => setStep((current) => Math.max(current - 1, 0))}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground hover:bg-background disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeft size={15} /> Previous
        </button>

        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            disabled={saving || uploadingImages}
            onClick={() => void persistDraft(true)}
            className="min-h-10 rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground hover:bg-background disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {saving ? "Saving..." : "Save as Draft"}
          </button>
          {step < steps.length - 1 ? (
            <button
              type="button"
              disabled={saving || uploadingImages}
              onClick={() => void handleNext()}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-4 text-xs font-semibold text-white hover:bg-brand-primary-dark disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Next Step <ArrowRight size={15} />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving || uploadingImages}
              onClick={() => void handleSubmitForReview()}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-4 text-xs font-semibold text-white hover:bg-brand-primary-dark disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {saving ? "Submitting..." : "Submit for Review"}
              <ArrowRight size={15} />
            </button>
          )}
        </div>
      </div>

      <p className="mt-4 text-xs text-muted-foreground">
        You can return to your{" "}
        <Link
          to={routes.myHotels}
          className="font-semibold text-brand-accent-text underline underline-offset-2 hover:text-brand-primary"
        >
          hotel portfolio
        </Link>{" "}
        at any time.
      </p>
    </div>
  );
}

function ReviewSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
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
