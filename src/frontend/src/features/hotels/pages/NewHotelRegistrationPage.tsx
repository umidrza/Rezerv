import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import SuccessMessage from "../../../shared/components/SuccessMessage";
import LoadingState from "../../../shared/components/LoadingState";
import HotelRegistrationStep from "../components/HotelRegistrationStep";
import { MAX_HOTEL_REGISTRATION_IMAGES } from "../constants/hotelRegistration";
import { routes } from "../../../shared/routing/routes";
import { validateImageFiles } from "../utils/imageValidation";
import {
  getMyHotelRegistration,
  saveHotelRegistrationDraft,
  submitHotelRegistration,
  uploadHotelRegistrationImage,
} from "../api/hotelRegistrationService";
import type {
  HotelRegistration,
  HotelRegistrationData,
  RegistrationForm,
} from "../types/hotelRegistration";

const steps = [
  "Basic Info",
  "Location",
  "Facilities",
  "Policies",
  "Images",
  "Review",
] as const;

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
    if (form.imageUrls.length >= MAX_HOTEL_REGISTRATION_IMAGES) {
      setError(
        `You can add up to ${MAX_HOTEL_REGISTRATION_IMAGES} image URLs.`,
      );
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

    const remainingSlots = Math.max(
      0,
      MAX_HOTEL_REGISTRATION_IMAGES - form.imageUrls.length,
    );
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

        <HotelRegistrationStep
          step={step}
          form={form}
          newImageUrl={newImageUrl}
          saving={saving}
          uploadingImages={uploadingImages}
          onInputChange={handleInputChange}
          onToggleFacility={toggleFacility}
          onImageFilesChange={(event) => void handleImageFilesChange(event)}
          onImageUrlChange={setNewImageUrl}
          onAddImage={addImage}
          onRemoveImage={(index) =>
            updateField(
              "imageUrls",
              form.imageUrls.filter((_, itemIndex) => itemIndex !== index),
            )
          }
        />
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
