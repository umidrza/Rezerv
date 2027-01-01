import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Check,
  ImagePlus,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import FormField from "../../../shared/components/FormField";
import FormInput from "../../../shared/components/FormInput";
import LoadingState from "../../../shared/components/LoadingState";
import PropertyManagementHeader from "../components/PropertyManagementHeader";
import { createRoomTypeWizard } from "../api/hotelService";
import { amenityOptions, bedTypes } from "../constants/roomTypeOptions";
import { useMyHotels } from "../hooks/useMyHotels";
import { getErrorMessage } from "../../../shared/lib/getErrorMessage";
import { formatCurrency, PAYMENT_CURRENCY } from "../../../shared/lib/formatCurrency";
import { getAssetUrl } from "../../../shared/api/client";
import { routes } from "../../../shared/routing/routes";
import { MAX_IMAGE_SIZE_BYTES, validateImageFiles } from "../utils/imageValidation";
import type { CreateRoomTypeWizardRequest, RoomTypeBed } from "../types/roomType";

const steps = ["Basic Info", "Beds", "Amenities", "Images", "Pricing", "Review"];
const cardClass =
  "rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-6";
const labelClass = "mb-2 block text-xs font-medium text-foreground";
const primaryButtonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-5 py-2.5 text-xs font-semibold text-white hover:bg-brand-primary-dark disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
const secondaryButtonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-background disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

interface WizardForm {
  hotelId: string;
  name: string;
  description: string;
  roomSizeSquareMeters: string;
  numberOfPhysicalRooms: string;
  maximumAdults: string;
  maximumChildren: string;
  roomNumberPrefix: string;
  floor: string;
  beds: RoomTypeBed[];
  amenities: string[];
  pricePerNight: string;
  images: File[];
}

const defaultForm: WizardForm = {
  hotelId: "",
  name: "",
  description: "",
  roomSizeSquareMeters: "",
  numberOfPhysicalRooms: "1",
  maximumAdults: "2",
  maximumChildren: "0",
  roomNumberPrefix: "",
  floor: "1",
  beds: [{ bedType: "King", quantity: 1 }],
  amenities: [],
  pricePerNight: "",
  images: [],
};

function isValidForm(form: WizardForm, step: number, hasHotel: boolean): boolean {
  if (step === 0) {
    const adults = Number(form.maximumAdults);
    const children = Number(form.maximumChildren);
    const roomSize = Number(form.roomSizeSquareMeters);
    const physicalRooms = Number(form.numberOfPhysicalRooms);
    const floor = Number(form.floor);
    return hasHotel &&
      Boolean(form.name.trim()) &&
      roomSize >= 1 && roomSize <= 5000 &&
      physicalRooms > 0 && physicalRooms <= 1000 &&
      adults > 0 &&
      children >= 0 &&
      adults + children <= 100 &&
      /^[A-Za-z0-9-]{1,20}$/.test(form.roomNumberPrefix.trim()) &&
      floor >= 0 && floor <= 200;
  }
  if (step === 1) {
    if (form.beds.length === 0 || form.beds.length > 20) return false;
    const quantitiesByType = new Map<string, number>();
    for (const bed of form.beds) {
      if (!bed.bedType.trim() || bed.quantity < 1 || bed.quantity > 10) return false;
      const key = bed.bedType.trim().toLowerCase();
      quantitiesByType.set(key, (quantitiesByType.get(key) ?? 0) + bed.quantity);
    }
    return [...quantitiesByType.values()].every((quantity) => quantity <= 10);
  }
  if (step === 4) {
    const price = Number(form.pricePerNight);
    return price > 0 && price <= 99999999.99;
  }
  return true;
}

export default function RoomTypeWizardPage() {
  const [searchParams] = useSearchParams();
  const requestedHotelId = searchParams.get("hotelId") ?? "";
  const navigate = useNavigate();
  const { hotels, loading: hotelsLoading, error: hotelsError } = useMyHotels();
  const [form, setForm] = useState<WizardForm>({
    ...defaultForm,
    hotelId: requestedHotelId,
  });
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [imagePreviews, setImagePreviews] = useState<Array<{ file: File; url: string }>>([]);
  const imagePreviewsRef = useRef<Array<{ file: File; url: string }>>([]);

  const hotelId = hotels.some((hotel) => hotel.id === form.hotelId)
    ? form.hotelId
    : hotels.find((hotel) => hotel.id === requestedHotelId)?.id ?? hotels[0]?.id ?? "";
  const selectedHotel = hotels.find((hotel) => hotel.id === hotelId);

  useEffect(() => () => {
    imagePreviewsRef.current.forEach((preview) => URL.revokeObjectURL(preview.url));
  }, []);

  function updateForm<K extends keyof WizardForm>(key: K, value: WizardForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setError("");
  }

  function handleImageSelection(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!selectedFiles.length) return;

    const validationError = validateImageFiles(selectedFiles);
    if (validationError) {
      setError(validationError);
      return;
    }
    if (selectedFiles.some((file) => file.size === 0)) {
      setError("Selected images cannot be empty.");
      return;
    }
    if (form.images.length + selectedFiles.length > 10) {
      setError("You can upload up to 10 room type images.");
      return;
    }
    if ([...form.images, ...selectedFiles].reduce((total, file) => total + file.size, 0) >
      MAX_IMAGE_SIZE_BYTES * 10) {
      setError("The combined image size cannot exceed 50 MB.");
      return;
    }

    const addedPreviews = selectedFiles.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    const nextPreviews = [...imagePreviews, ...addedPreviews];
    imagePreviewsRef.current = nextPreviews;
    setImagePreviews(nextPreviews);
    updateForm("images", [...form.images, ...selectedFiles]);
  }

  function removeImage(index: number) {
    const preview = imagePreviews[index];
    if (preview) {
      URL.revokeObjectURL(preview.url);
      const nextPreviews = imagePreviews.filter((_, currentIndex) => currentIndex !== index);
      imagePreviewsRef.current = nextPreviews;
      setImagePreviews(nextPreviews);
    }
    updateForm("images", form.images.filter((_, fileIndex) => fileIndex !== index));
  }

  function updateBed(index: number, patch: Partial<RoomTypeBed>) {
    updateForm(
      "beds",
      form.beds.map((bed, currentIndex) =>
        currentIndex === index ? { ...bed, ...patch } : bed,
      ),
    );
  }

  async function submitWizard() {
    if (!isValidForm(form, 0, Boolean(hotelId)) ||
        !isValidForm(form, 1, Boolean(hotelId)) ||
        !isValidForm(form, 4, Boolean(hotelId))) {
      setError("Complete the required room details before creating this room type.");
      setStep(!isValidForm(form, 0, Boolean(hotelId)) ? 0
        : !isValidForm(form, 1, Boolean(hotelId)) ? 1 : 4);
      return;
    }

    const request: CreateRoomTypeWizardRequest = {
      hotelId,
      name: form.name.trim(),
      description: form.description.trim(),
      roomSizeSquareMeters: Number(form.roomSizeSquareMeters),
      numberOfPhysicalRooms: Number(form.numberOfPhysicalRooms),
      maximumAdults: Number(form.maximumAdults),
      maximumChildren: Number(form.maximumChildren),
      roomNumberPrefix: form.roomNumberPrefix.trim(),
      floor: Number(form.floor),
      beds: form.beds.map((bed) => ({
        bedType: bed.bedType.trim(),
        quantity: Number(bed.quantity),
      })),
      amenities: form.amenities,
      pricePerNight: Number(form.pricePerNight),
      images: form.images,
    };

    setSaving(true);
    setError("");
    try {
      const saved = await createRoomTypeWizard(request);
      navigate(`${routes.roomTypes}?hotelId=${encodeURIComponent(saved.hotelId)}`);
    } catch (submitError) {
      setError(getErrorMessage(submitError, "Failed to create room type."));
    } finally {
      setSaving(false);
    }
  }

  function goNext() {
    if (!isValidForm(form, step, Boolean(hotelId))) {
      setError("Complete the required fields to continue.");
      return;
    }
    setError("");
    setStep((current) => Math.min(current + 1, steps.length - 1));
  }

  if (hotelsLoading) return <LoadingState message="Loading your hotels..." />;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <PropertyManagementHeader
        title="Add Room Type"
        description={`Create a room category${selectedHotel ? ` for ${selectedHotel.name}` : ""}.`}
        action={
          <Link
            to={`${routes.roomTypes}${hotelId ? `?hotelId=${encodeURIComponent(hotelId)}` : ""}`}
            className="text-xs font-semibold text-brand-accent-text hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Back to Room Types
          </Link>
        }
      />

      {hotelsError && <div className="mb-4"><ErrorMessage message={hotelsError} /></div>}
      {!hotels.length ? (
        <div className={`${cardClass} text-sm text-muted-foreground`}>
          Add or get assigned to a hotel before creating a room type.
        </div>
      ) : (
        <section className={cardClass} aria-label="Room type setup">
          <ol className="mb-6 grid grid-cols-2 gap-2 border-b border-border pb-5 sm:grid-cols-3 lg:grid-cols-6">
            {steps.map((label, index) => {
              const isComplete = index < step;
              const isCurrent = index === step;
              return (
                <li key={label}>
                  <button
                    type="button"
                    onClick={() => index < step && setStep(index)}
                    disabled={index > step}
                    aria-current={isCurrent ? "step" : undefined}
                    className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 ${
                      isCurrent
                        ? "bg-brand-subtle text-brand-accent-text"
                        : isComplete
                          ? "text-muted-foreground hover:bg-background"
                          : "text-muted-foreground"
                    }`}
                  >
                    <span className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[10px] ${
                      isCurrent ? "bg-brand-primary dark:text-brand-primary-foreground text-white"
                        : isComplete ? "bg-surface-hover text-foreground"
                          : "border border-border"
                    }`}>
                      {isComplete ? <Check size={12} aria-hidden="true" /> : index + 1}
                    </span>
                    {label}
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="min-h-[360px]">
            {step === 0 && (
              <div>
                <h2 className="text-lg font-semibold text-foreground">Basic Information</h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">Set the room profile and generate its physical room inventory.</p>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <FormField label="Hotel" htmlFor="wizard-hotel" labelClassName={labelClass}>
                    <select
                      id="wizard-hotel"
                      value={hotelId}
                      onChange={(event) => updateForm("hotelId", event.target.value)}
                      className="field-control"
                      required
                    >
                      {hotels.map((hotel) => <option key={hotel.id} value={hotel.id}>{hotel.name}</option>)}
                    </select>
                  </FormField>
                  <FormField label="Room Type Name" htmlFor="wizard-name" labelClassName={labelClass}>
                    <FormInput id="wizard-name" value={form.name} maxLength={100} onChange={(event) => updateForm("name", event.target.value)} placeholder="e.g. Deluxe King Room" required />
                  </FormField>
                  <FormField label="Room Size (m²)" htmlFor="wizard-size" labelClassName={labelClass}>
                    <FormInput id="wizard-size" type="number" min={1} max={5000} step="0.1" value={form.roomSizeSquareMeters} onChange={(event) => updateForm("roomSizeSquareMeters", event.target.value)} placeholder="e.g. 32" required />
                  </FormField>
                  <FormField label="Number of Physical Rooms" htmlFor="wizard-count" labelClassName={labelClass}>
                    <FormInput id="wizard-count" type="number" min={1} max={1000} value={form.numberOfPhysicalRooms} onChange={(event) => updateForm("numberOfPhysicalRooms", event.target.value)} required />
                  </FormField>
                  <FormField label="Maximum Adults" htmlFor="wizard-adults" labelClassName={labelClass}>
                    <FormInput id="wizard-adults" type="number" min={1} max={100} value={form.maximumAdults} onChange={(event) => updateForm("maximumAdults", event.target.value)} required />
                  </FormField>
                  <FormField label="Maximum Children" htmlFor="wizard-children" labelClassName={labelClass}>
                    <FormInput id="wizard-children" type="number" min={0} max={100} value={form.maximumChildren} onChange={(event) => updateForm("maximumChildren", event.target.value)} required />
                  </FormField>
                  <FormField label="Room Number Prefix" htmlFor="wizard-prefix" labelClassName={labelClass}>
                    <FormInput id="wizard-prefix" value={form.roomNumberPrefix} maxLength={20} onChange={(event) => updateForm("roomNumberPrefix", event.target.value)} placeholder="e.g. DK" required />
                    <p className="mt-1 text-[11px] text-muted-foreground">Generated as {form.roomNumberPrefix.trim() || "PREFIX"}-01, -02…</p>
                  </FormField>
                  <FormField label="Floor" htmlFor="wizard-floor" labelClassName={labelClass}>
                    <FormInput id="wizard-floor" type="number" min={0} max={200} value={form.floor} onChange={(event) => updateForm("floor", event.target.value)} required />
                  </FormField>
                  <FormField label="Description" htmlFor="wizard-description" labelClassName={labelClass} className="sm:col-span-2">
                    <textarea id="wizard-description" value={form.description} maxLength={1000} rows={4} onChange={(event) => updateForm("description", event.target.value)} className="field-control min-h-24" placeholder="Describe this room type." />
                  </FormField>
                </div>
              </div>
            )}

            {step === 1 && (
              <div>
                <h2 className="text-lg font-semibold text-foreground">Bed Configuration</h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">Choose the bed types and quantities included in each room.</p>
                <div className="mt-5 space-y-3">
                  {form.beds.map((bed, index) => (
                    <div key={`${index}-${bed.bedType}`} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-[1fr_150px_auto] sm:items-end">
                      <FormField label="Bed Type" htmlFor={`bed-type-${index}`} labelClassName={labelClass}>
                        <select id={`bed-type-${index}`} className="field-control" value={bed.bedType} onChange={(event) => updateBed(index, { bedType: event.target.value })}>
                          {bedTypes.map((type) => <option key={type}>{type}</option>)}
                        </select>
                      </FormField>
                      <FormField label="Quantity" htmlFor={`bed-quantity-${index}`} labelClassName={labelClass}>
                        <FormInput id={`bed-quantity-${index}`} type="number" min={1} max={10} value={bed.quantity} onChange={(event) => updateBed(index, { quantity: Number(event.target.value) })} />
                      </FormField>
                      <button type="button" onClick={() => updateForm("beds", form.beds.filter((_, bedIndex) => bedIndex !== index))} className={`${secondaryButtonClass} px-3`} aria-label={`Remove ${bed.bedType} bed`}>
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                  <button type="button" disabled={form.beds.length >= 20} onClick={() => updateForm("beds", [...form.beds, { bedType: "Queen", quantity: 1 }])} className={secondaryButtonClass}>
                    <Plus size={14} aria-hidden="true" /> Add another bed
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <h2 className="text-lg font-semibold text-foreground">Room Amenities</h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">Select amenities available to guests in this room type.</p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {amenityOptions.map((amenity) => {
                    const checked = form.amenities.includes(amenity);
                    return (
                      <label key={amenity} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-xs font-medium ${
                        checked ? "border-brand-primary-dark bg-brand-subtle text-brand-accent-text" : "border-border text-foreground hover:bg-background"
                      }`}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => updateForm(
                            "amenities",
                            checked
                              ? form.amenities.filter((item) => item !== amenity)
                              : [...form.amenities, amenity],
                          )}
                          className="size-4 accent-brand-primary"
                        />
                        {amenity}
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <h2 className="text-lg font-semibold text-foreground">Room Images</h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">Upload up to 10 JPG, PNG, or WebP images. Each image can be up to 5 MB.</p>
                <label className="mt-5 flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-background px-4 py-8 text-center hover:border-brand-primary-dark hover:bg-brand-subtle focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
                  <ImagePlus size={28} className="text-brand-primary" aria-hidden="true" />
                  <span className="mt-3 text-sm font-semibold text-foreground">Choose room images</span>
                  <span className="mt-1 text-xs text-muted-foreground">JPG, PNG, WebP · Max 10 images, 50 MB total</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handleImageSelection} className="sr-only" aria-label="Choose room images" />
                </label>
                {imagePreviews.length > 0 && (
                  <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {imagePreviews.map((preview, index) => (
                      <li key={`${preview.file.name}-${index}`} className="relative overflow-hidden rounded-lg border border-border">
                        <img src={preview.url} alt={`Selected room image ${index + 1}`} className="h-32 w-full object-cover" />
                        <p className="truncate px-2 py-1.5 text-[10px] text-muted-foreground">{preview.file.name}</p>
                        <button type="button" onClick={() => removeImage(index)} className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-card/95 text-foreground shadow-sm hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-ring" aria-label={`Remove ${preview.file.name}`}>
                          <X size={14} aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {step === 4 && (
              <div className="mx-auto max-w-xl">
                <h2 className="text-lg font-semibold text-foreground">Pricing</h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">Set the standard nightly rate for this room type.</p>
                <div className="mt-6">
                  <FormField label={`Price Per Night (${PAYMENT_CURRENCY})`} htmlFor="wizard-price" labelClassName={labelClass}>
                    <FormInput id="wizard-price" type="number" min={0.01} max={99999999.99} step="0.01" value={form.pricePerNight} onChange={(event) => updateForm("pricePerNight", event.target.value)} placeholder="0.00" required />
                  </FormField>
                </div>
                <p className="mt-3 rounded-lg bg-brand-subtle px-3 py-2 text-xs leading-5 text-brand-accent-text">
                  The booking total will use this rate for each night. You can update pricing later.
                </p>
              </div>
            )}

            {step === 5 && (
              <div>
                <h2 className="text-lg font-semibold text-foreground">Review Room Type</h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">Confirm the room profile and generated room numbers before creating it.</p>
                <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_220px]">
                  <dl className="grid gap-3 rounded-lg border border-border p-4 text-xs sm:grid-cols-2">
                    <div><dt className="text-muted-foreground">Hotel</dt><dd className="mt-1 font-semibold text-foreground">{selectedHotel?.name}</dd></div>
                    <div><dt className="text-muted-foreground">Room type</dt><dd className="mt-1 font-semibold text-foreground">{form.name || "—"}</dd></div>
                    <div><dt className="text-muted-foreground">Room size</dt><dd className="mt-1 font-semibold text-foreground">{form.roomSizeSquareMeters || "—"} m²</dd></div>
                    <div><dt className="text-muted-foreground">Guest capacity</dt><dd className="mt-1 font-semibold text-foreground">{form.maximumAdults} adults, {form.maximumChildren} children</dd></div>
                    <div><dt className="text-muted-foreground">Physical rooms</dt><dd className="mt-1 font-semibold text-foreground">{form.numberOfPhysicalRooms} on floor {form.floor}</dd></div>
                    <div><dt className="text-muted-foreground">Room numbers</dt><dd className="mt-1 font-semibold text-foreground">{form.roomNumberPrefix || "PREFIX"}-01 onward (existing numbers are skipped)</dd></div>
                    <div className="sm:col-span-2"><dt className="text-muted-foreground">Beds</dt><dd className="mt-1 font-semibold text-foreground">{form.beds.map((bed) => `${bed.quantity} × ${bed.bedType}`).join(", ") || "None selected"}</dd></div>
                    <div className="sm:col-span-2"><dt className="text-muted-foreground">Amenities</dt><dd className="mt-1 font-semibold text-foreground">{form.amenities.join(", ") || "None selected"}</dd></div>
                    <div><dt className="text-muted-foreground">Images</dt><dd className="mt-1 font-semibold text-foreground">{form.images.length}</dd></div>
                    <div><dt className="text-muted-foreground">Nightly price</dt><dd className="mt-1 font-semibold text-foreground">{formatCurrency(Number(form.pricePerNight) || 0)}</dd></div>
                  </dl>
                  <div className="flex items-center justify-center rounded-lg border border-border bg-background p-4">
                    {imagePreviews[0] ? (
                      <img src={imagePreviews[0].url} alt="Room type preview" className="h-36 w-full rounded-md object-cover" />
                    ) : selectedHotel?.primaryImageUrl ? (
                      <img src={getAssetUrl(selectedHotel.primaryImageUrl)} alt={`${selectedHotel.name} property`} className="h-36 w-full rounded-md object-cover" />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <BedDouble size={36} strokeWidth={1.4} aria-hidden="true" />
                        <span className="text-[11px]">No image selected</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {error && <div className="mt-4"><ErrorMessage message={error} /></div>}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => step === 0
                ? navigate(`${routes.roomTypes}${hotelId ? `?hotelId=${encodeURIComponent(hotelId)}` : ""}`)
                : setStep((current) => Math.max(current - 1, 0))}
              className={secondaryButtonClass}
            >
              <ArrowLeft size={14} aria-hidden="true" /> {step === 0 ? "Cancel" : "Previous"}
            </button>
            <span className="text-[11px] text-muted-foreground">Step {step + 1} of {steps.length}</span>
            {step < steps.length - 1 ? (
              <button type="button" onClick={goNext} className={primaryButtonClass}>
                Next Step <ArrowRight size={14} aria-hidden="true" />
              </button>
            ) : (
              <button type="button" onClick={() => void submitWizard()} disabled={saving} className={primaryButtonClass}>
                {saving ? "Creating..." : "Create Room Type"}
                {!saving && <Check size={14} aria-hidden="true" />}
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
