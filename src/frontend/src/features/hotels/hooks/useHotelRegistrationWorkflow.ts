import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { routes } from "../../../shared/routing/routes";
import {
  getMyHotelRegistration,
  saveHotelRegistrationDraft,
  submitHotelRegistration,
  uploadHotelRegistrationImage,
} from "../api/hotelRegistrationService";
import {
  hotelRegistrationSteps,
  MAX_HOTEL_REGISTRATION_IMAGES,
} from "../constants/hotelRegistration";
import { validateImageFiles } from "../utils/imageValidation";
import type {
  HotelRegistration,
  HotelRegistrationData,
  HotelRegistrationStatus,
  RegistrationForm,
} from "../types/hotelRegistration";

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

export default function useHotelRegistrationWorkflow() {
  const location = useLocation();
  const navigate = useNavigate();
  const draftId = useMemo(
    () => new URLSearchParams(location.search).get("draftId"),
    [location.search],
  );
  const panelRef = useRef<HTMLFieldSetElement>(null);
  const createdDraftIdRef = useRef<string | null>(null);
  const [form, setForm] = useState<RegistrationForm>(emptyForm);
  const [step, setStep] = useState(0);
  const [registrationId, setRegistrationId] = useState<string | undefined>(
    draftId ?? undefined,
  );
  const [registrationStatus, setRegistrationStatus] =
    useState<HotelRegistrationStatus | null>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [loading, setLoading] = useState(Boolean(draftId));
  const [saving, setSaving] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [newImageUrl, setNewImageUrl] = useState("");
  const isEditable =
    !draftId ||
    registrationStatus === "Draft" ||
    registrationStatus === "Rejected";

  useEffect(() => {
    if (!draftId) return;
    if (createdDraftIdRef.current === draftId) {
      createdDraftIdRef.current = null;
      return;
    }

    const controller = new AbortController();

    void getMyHotelRegistration(draftId, controller.signal)
      .then((registration) => {
        setError("");
        setRegistrationId(registration.id);
        setRegistrationStatus(registration.status);
        setForm(toForm(registration.data));
        setAdminNotes(
          registration.status === "Rejected"
            ? registration.adminNotes ?? ""
            : "",
        );
        if (
          registration.status !== "Draft" &&
          registration.status !== "Rejected"
        ) {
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

  async function persistDraft(
    showSuccess: boolean,
  ): Promise<HotelRegistration | null> {
    if (!isEditable) return null;
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const registration = await saveHotelRegistrationDraft(
        toData(form),
        registrationId,
      );
      setRegistrationId(registration.id);
      setRegistrationStatus(registration.status);
      if (!draftId) {
        createdDraftIdRef.current = registration.id;
        navigate(
          `${routes.newHotel}?draftId=${encodeURIComponent(registration.id)}`,
          { replace: true },
        );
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
    if (!isEditable) {
      setStep((current) =>
        Math.min(current + 1, hotelRegistrationSteps.length - 1),
      );
      return;
    }
    if (!validateCurrentStep()) return;
    const registration = await persistDraft(false);
    if (registration) {
      setStep((current) =>
        Math.min(current + 1, hotelRegistrationSteps.length - 1),
      );
      setSuccess("");
    }
  }

  async function handleSubmitForReview() {
    if (!isEditable) return;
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

      setSuccess(
        `${files.length} ${files.length === 1 ? "image" : "images"} uploaded.`,
      );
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

  function removeImage(index: number) {
    updateField(
      "imageUrls",
      form.imageUrls.filter((_, itemIndex) => itemIndex !== index),
    );
  }

  return {
    panelRef,
    form,
    step,
    setStep,
    adminNotes,
    loading,
    saving,
    uploadingImages,
    error,
    success,
    newImageUrl,
    setNewImageUrl,
    isEditable,
    handleInputChange,
    toggleFacility,
    handleImageFilesChange,
    addImage,
    removeImage,
    persistDraft,
    handleNext,
    handleSubmitForReview,
  };
}
