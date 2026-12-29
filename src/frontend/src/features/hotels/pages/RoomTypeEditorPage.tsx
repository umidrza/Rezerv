import { useCallback, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import FormField from "../../../shared/components/FormField";
import FormInput from "../../../shared/components/FormInput";
import LoadingState from "../../../shared/components/LoadingState";
import PropertyManagementHeader from "../components/PropertyManagementHeader";
import { getRoomTypeById, createRoomType, updateRoomType } from "../api/hotelService";
import { useMyHotels } from "../hooks/useMyHotels";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { getErrorMessage } from "../../../shared/lib/getErrorMessage";
import { PAYMENT_CURRENCY } from "../../../shared/lib/formatCurrency";
import { roomManagementPath, routes } from "../../../shared/routing/routes";
import type {
  CreateRoomTypeRequest,
  RoomType,
  UpdateRoomTypeRequest,
} from "../types/roomType";

const emptyForm: CreateRoomTypeRequest = {
  hotelId: "",
  name: "",
  description: "",
  capacity: 1,
  pricePerNight: 1,
  roomSizeSquareMeters: undefined,
  maximumAdults: 1,
  maximumChildren: 0,
  beds: [{ bedType: "King", quantity: 1 }],
  amenities: [],
};

const bedTypes = ["King", "Queen", "Double", "Twin", "Single", "Sofa bed"];
const amenityOptions = [
  "Free Wi-Fi",
  "Air conditioning",
  "Mini fridge",
  "Work desk",
  "Smart TV",
  "Private bathroom",
  "Balcony",
  "Coffee maker",
];

export default function RoomTypeEditorPage() {
  const { roomTypeId } = useParams();
  const [searchParams] = useSearchParams();
  const requestedHotelId = searchParams.get("hotelId") ?? "";
  const isEditing = Boolean(roomTypeId);
  const pricingOnly = searchParams.get("focus") === "price";
  const activeSection =
    searchParams.get("section") ??
    (pricingOnly ? "pricing" : "general");
  const navigate = useNavigate();
  const { hotels, loading: hotelsLoading, error: hotelsError } = useMyHotels();
  const [draft, setDraft] = useState<{
    key: string;
    value: CreateRoomTypeRequest;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const fetchRoomType = useCallback(
    (signal: AbortSignal) =>
      roomTypeId ? getRoomTypeById(roomTypeId, signal) : Promise.resolve(null),
    [roomTypeId],
  );
  const {
    data: roomType,
    loading: roomTypeLoading,
    error: roomTypeError,
  } = useAsyncData<RoomType | null>({
    fetchData: fetchRoomType,
    fallbackError: "Failed to load room type.",
    initialData: null,
    enabled: isEditing,
  });

  const formKey = `${roomTypeId ?? "new"}:${requestedHotelId}`;
  const roomTypeForm = roomType
    ? {
        hotelId: roomType.hotelId,
        name: roomType.name,
        description: roomType.description,
        capacity: roomType.capacity,
        pricePerNight: roomType.pricePerNight,
        roomSizeSquareMeters: roomType.roomSizeSquareMeters,
        maximumAdults: roomType.maximumAdults,
        maximumChildren: roomType.maximumChildren,
        beds: roomType.beds,
        amenities: roomType.amenities,
      }
    : { ...emptyForm, hotelId: requestedHotelId };
  const currentForm =
    draft?.key === formKey ? draft.value : roomTypeForm;
  const selectedHotelId = hotels.some(
    (hotel) => hotel.id === currentForm.hotelId,
  )
    ? currentForm.hotelId
    : hotels[0]?.id ?? "";
  const effectiveForm = { ...currentForm, hotelId: selectedHotelId };

  function updateField<K extends keyof CreateRoomTypeRequest>(
    key: K,
    value: CreateRoomTypeRequest[K],
  ) {
    setDraft({
      key: formKey,
      value: { ...effectiveForm, [key]: value },
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError("");

    const request: UpdateRoomTypeRequest = {
      name: effectiveForm.name.trim(),
      description: effectiveForm.description.trim(),
      capacity: Number(effectiveForm.capacity),
      pricePerNight: Number(effectiveForm.pricePerNight),
      roomSizeSquareMeters: effectiveForm.roomSizeSquareMeters
        ? Number(effectiveForm.roomSizeSquareMeters)
        : undefined,
      maximumAdults: effectiveForm.maximumAdults
        ? Number(effectiveForm.maximumAdults)
        : undefined,
      maximumChildren: Number(effectiveForm.maximumChildren ?? 0),
      beds: effectiveForm.beds,
      amenities: effectiveForm.amenities,
    };

    if (!request.name) {
      setSubmitError("Room type name is required.");
      return;
    }

    setSaving(true);
    try {
      const saved = isEditing && roomTypeId
        ? await updateRoomType(roomTypeId, request)
        : await createRoomType({
            hotelId: effectiveForm.hotelId,
            name: request.name,
            description: request.description,
            capacity: request.capacity,
            pricePerNight: request.pricePerNight,
          });
      navigate(`${routes.roomTypes}?hotelId=${encodeURIComponent(saved.hotelId)}`);
    } catch (error) {
      setSubmitError(
        getErrorMessage(
          error,
          isEditing ? "Failed to update room type." : "Failed to create room type.",
        ),
      );
    } finally {
      setSaving(false);
    }
  }

  if (hotelsLoading || (isEditing && roomTypeLoading)) {
    return <LoadingState message={isEditing ? "Loading room type..." : "Loading your hotels..."} />;
  }

  if (isEditing && !roomType) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
        <ErrorMessage message={roomTypeError || "Room type not found."} />
      </div>
    );
  }

  const selectedHotel = hotels.find((hotel) => hotel.id === effectiveForm.hotelId);
  const title = activeSection === "beds"
    ? "Beds & Occupancy"
    : activeSection === "amenities"
      ? "Amenities"
      : activeSection === "images"
        ? "Room Images"
        : activeSection === "pricing"
          ? "Pricing & Units"
          : activeSection === "review"
            ? "Review Room Type"
            : pricingOnly
              ? "Pricing"
              : isEditing
                ? "Edit Room Type"
                : "Add Room Type";

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <PropertyManagementHeader
        title={title}
        description={
          isEditing
            ? `${roomType?.name ?? "Room category"} · ${selectedHotel?.name ?? "The hotel"}${roomType?.roomSizeSquareMeters ? ` · ${roomType.roomSizeSquareMeters} m²` : ""}`
            : "Create a sellable room category, then add its physical rooms."
        }
        action={
          <div className="flex items-center">
            <Link
              to={`${routes.roomTypes}?hotelId=${encodeURIComponent(effectiveForm.hotelId)}`}
              className="inline-flex min-h-10 items-center rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-background"
            >
              Cancel
            </Link>
          </div>
        }
      />

        {(hotelsError || roomTypeError) && (
          <div className="mt-4">
            <ErrorMessage message={hotelsError || roomTypeError} />
          </div>
        )}

        {!isEditing && hotels.length === 0 ? (
          <div className="mt-5 rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
            Add or get assigned to a hotel before creating a room type.
          </div>
        ) : (
          <>
            <section
              className="mt-6 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-6"
              aria-label="Room type setup"
            >
              <ol className="mb-6 grid grid-cols-2 gap-2 border-b border-border pb-5 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  ["general", "General Info", ""],
                  ["beds", "Beds & Occupancy", "?section=beds"],
                  ["amenities", "Amenities", "?section=amenities"],
                  ["images", "Images", "?section=images"],
                  ["pricing", "Pricing & Units", "?section=pricing"],
                  ["review", "Review", "?section=review"],
                ].map(([section, label, query], index) => {
                  const to = isEditing && roomTypeId
                    ? `/room-types/${encodeURIComponent(roomTypeId)}/edit${query}`
                    : section === "pricing"
                      ? `${routes.newRoomType}?${requestedHotelId ? `hotelId=${encodeURIComponent(requestedHotelId)}&` : ""}focus=price`
                      : routes.newRoomType;
                  const isCurrent = activeSection === section;
                  return (
                    <li key={section}>
                      <Link
                        to={to}
                        aria-current={isCurrent ? "step" : undefined}
                        className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-[11px] font-semibold ${
                          isCurrent
                            ? "bg-brand-subtle text-brand-accent-text"
                            : "text-muted-foreground hover:bg-background"
                        }`}
                      >
                        <span className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[10px] ${
                          isCurrent
                            ? "bg-brand-primary dark:text-brand-primary-foreground text-white"
                            : "border border-border"
                        }`}>
                          {index + 1}
                        </span>
                        {label}
                      </Link>
                    </li>
                  );
                })}
              </ol>

            <form
              id="room-type-editor"
              onSubmit={handleSubmit}
              className="min-h-[360px]"
            >
              <h2 className="text-[16px] font-bold tracking-[-0.2px] text-foreground">
                {activeSection === "general"
                  ? "General Information"
                  : activeSection === "beds"
                    ? "Beds & Occupancy"
                    : activeSection === "amenities"
                      ? "Room Amenities"
                      : activeSection === "images"
                        ? "Room Images"
                        : activeSection === "review"
                          ? "Review Room Type"
                          : "Pricing & Units"}
              </h2>
              <p className="mt-1 text-[10px] text-muted-foreground">
                {activeSection === "general"
                  ? "Category title, room dimensions, and public description shown on Rezerv."
                  : activeSection === "beds"
                    ? "Configure bed types and manage physical room units."
                    : activeSection === "amenities"
                      ? "Select amenities included with this room category."
                      : activeSection === "images"
                        ? "Manage room-type presentation and physical room photos."
                        : activeSection === "review"
                          ? "Confirm the room profile before saving."
                          : "Set the nightly rate and manage physical room units."}
              </p>

              {submitError && (
                <div className="mt-4">
                  <ErrorMessage message={submitError} />
                </div>
              )}

              {!isEditing && (
                <FormField
                  label="Hotel"
                  htmlFor="room-type-hotel"
                  labelClassName="mb-2 mt-5 block text-[10px] font-bold text-muted-foreground"
                >
                  <select
                    id="room-type-hotel"
                    value={effectiveForm.hotelId}
                    onChange={(event) => updateField("hotelId", event.target.value)}
                    required
                    className="field-control"
                  >
                    {hotels.map((hotel) => (
                      <option key={hotel.id} value={hotel.id}>
                        {hotel.name}
                      </option>
                    ))}
                  </select>
                </FormField>
              )}

              {activeSection === "general" && (
                <div className="mt-5">
                  <FormField
                    label="Room Type Name"
                    htmlFor="room-type-name"
                    labelClassName="mb-2 block text-[10px] font-bold text-muted-foreground"
                  >
                    <FormInput
                      id="room-type-name"
                      value={effectiveForm.name}
                      onChange={(event) => updateField("name", event.target.value)}
                      maxLength={100}
                      required
                      placeholder="e.g. Executive Suite"
                    />
                  </FormField>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="room-type-code"
                        className="mb-2 block text-[10px] font-bold text-muted-foreground"
                      >
                        Category Code
                      </label>
                      <input
                        id="room-type-code"
                        value={(effectiveForm.name || "ROOM")
                          .toUpperCase()
                          .replace(/[^A-Z0-9]+/g, "-")
                          .replace(/^-|-$/g, "")
                          .slice(0, 20)}
                        readOnly
                        className="field-control"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="room-type-status"
                        className="mb-2 block text-[10px] font-bold text-muted-foreground"
                      >
                        Listing Status
                      </label>
                      <select
                        id="room-type-status"
                        value={roomType && (roomType.activeRoomCount ?? 0) === 0 ? "inactive" : "active"}
                        disabled
                        className="field-control opacity-70"
                      >
                        <option value="active">Active (Bookable)</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <FormField
                      label="Room Size (m²)"
                      htmlFor="room-size"
                      labelClassName="mb-2 block text-[10px] font-bold text-muted-foreground"
                    >
                      <FormInput
                        id="room-size"
                        type="number"
                        min={1}
                        max={5000}
                        step="0.1"
                        value={effectiveForm.roomSizeSquareMeters ?? ""}
                        onChange={(event) =>
                          updateField(
                            "roomSizeSquareMeters",
                            event.target.value ? Number(event.target.value) : undefined,
                          )
                        }
                        placeholder="Not set"
                      />
                    </FormField>
                    <FormField
                      label="Maximum Guests"
                      htmlFor="room-type-capacity"
                      labelClassName="mb-2 block text-[10px] font-bold text-muted-foreground"
                    >
                      <FormInput
                        id="room-type-capacity"
                        type="number"
                        min={1}
                        max={100}
                        value={effectiveForm.capacity}
                        onChange={(event) => updateField("capacity", Number(event.target.value))}
                        required
                      />
                    </FormField>
                  </div>

                  <div className="mt-4">
                    <FormField
                      label="Description"
                      htmlFor="room-type-description"
                      labelClassName="mb-2 block text-[10px] font-bold text-muted-foreground"
                    >
                      <textarea
                        id="room-type-description"
                        value={effectiveForm.description}
                        onChange={(event) => updateField("description", event.target.value)}
                        maxLength={1000}
                        rows={4}
                        className="field-control min-h-24"
                        placeholder="Describe this room category."
                      />
                    </FormField>
                  </div>

                  <div className="mt-4 max-w-md">
                    <FormField
                      label={`Price Per Night (${PAYMENT_CURRENCY})`}
                      htmlFor="room-type-price"
                      labelClassName="mb-2 block text-[10px] font-bold text-muted-foreground"
                    >
                      <FormInput
                        id="room-type-price"
                        type="number"
                        min={0.01}
                        max={99999999.99}
                        step="0.01"
                        value={effectiveForm.pricePerNight}
                        onChange={(event) => updateField("pricePerNight", Number(event.target.value))}
                        required
                      />
                    </FormField>
                  </div>
                </div>
              )}

              {activeSection === "beds" && (
                <div className="mt-5 space-y-4">
                  <div className="space-y-3">
                    {(effectiveForm.beds ?? []).map((bed, index) => (
                      <div
                        key={`${bed.bedType}-${index}`}
                        className="grid gap-3 rounded-[10px] border border-border p-3 sm:grid-cols-[1fr_150px_auto] sm:items-end"
                      >
                        <FormField
                          label="Bed Type"
                          htmlFor={`bed-type-${index}`}
                          labelClassName="mb-2 block text-[10px] font-bold text-muted-foreground"
                        >
                          <select
                            id={`bed-type-${index}`}
                            value={bed.bedType}
                            onChange={(event) =>
                              updateField(
                                "beds",
                                (effectiveForm.beds ?? []).map((item, itemIndex) =>
                                  itemIndex === index
                                    ? { ...item, bedType: event.target.value }
                                    : item,
                                ),
                              )
                            }
                            className="field-control"
                          >
                            {bedTypes.map((type) => (
                              <option key={type}>{type}</option>
                            ))}
                          </select>
                        </FormField>
                        <FormField
                          label="Quantity"
                          htmlFor={`bed-quantity-${index}`}
                          labelClassName="mb-2 block text-[10px] font-bold text-muted-foreground"
                        >
                          <FormInput
                            id={`bed-quantity-${index}`}
                            type="number"
                            min={1}
                            max={10}
                            value={bed.quantity}
                            onChange={(event) =>
                              updateField(
                                "beds",
                                (effectiveForm.beds ?? []).map((item, itemIndex) =>
                                  itemIndex === index
                                    ? { ...item, quantity: Number(event.target.value) }
                                    : item,
                                ),
                              )
                            }
                          />
                        </FormField>
                        <button
                          type="button"
                          onClick={() =>
                            updateField(
                              "beds",
                              (effectiveForm.beds ?? []).filter(
                                (_, itemIndex) => itemIndex !== index,
                              ),
                            )
                          }
                          className="h-12 rounded-[8px] border border-border px-3 text-[10px] font-bold text-red-700 dark:text-red-200 hover:bg-red-50 dark:hover:bg-red-950"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateField("beds", [
                        ...(effectiveForm.beds ?? []),
                        { bedType: "Queen", quantity: 1 },
                      ])
                    }
                    className="h-9 rounded-[8px] border border-border px-3 text-[10px] font-bold text-muted-foreground hover:bg-background"
                  >
                    Add Bed Configuration
                  </button>
                  {roomTypeId && (
                    <Link
                      to={roomManagementPath(roomTypeId)}
                      className="ml-2 inline-flex h-9 items-center rounded-[8px] bg-brand-subtle px-3 text-[10px] font-bold text-brand-accent-text hover:bg-brand-subtle"
                    >
                      Manage Physical Units
                    </Link>
                  )}
                </div>
              )}

              {activeSection === "amenities" && (
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {amenityOptions.map((amenity) => {
                    const checked = (effectiveForm.amenities ?? []).includes(amenity);
                    return (
                      <label
                        key={amenity}
                        className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-[8px] border px-3 py-2 text-[10px] font-semibold ${
                          checked
                            ? "border-brand-primary-dark bg-brand-subtle text-brand-accent-text"
                            : "border-border text-muted-foreground hover:bg-background"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            updateField(
                              "amenities",
                              checked
                                ? (effectiveForm.amenities ?? []).filter(
                                    (item) => item !== amenity,
                                  )
                                : [...(effectiveForm.amenities ?? []), amenity],
                            )
                          }
                          className="size-4 accent-brand-primary"
                        />
                        {amenity}
                      </label>
                    );
                  })}
                </div>
              )}

              {activeSection === "images" && (
                <div className="mt-5">
                  <div className="grid min-h-32 place-items-center rounded-[10px] border-2 border-dashed border-border bg-background px-4 py-6 text-center">
                    <div>
                      <p className="text-[11px] font-bold text-muted-foreground">
                        Room photos are managed per physical room
                      </p>
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        Open Room Management to upload, reorder, or set primary room images.
                      </p>
                      {roomTypeId && (
                        <Link
                          to={roomManagementPath(roomTypeId)}
                          className="mt-3 inline-flex h-9 items-center rounded-[8px] bg-brand-primary dark:text-brand-primary-foreground px-4 text-[10px] font-bold text-white hover:bg-brand-primary-dark"
                        >
                          Manage Room Images
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activeSection === "review" && (
                <dl className="mt-5 grid gap-3 rounded-lg border border-border p-4 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="text-muted-foreground">Hotel</dt>
                    <dd className="mt-1 font-semibold text-foreground">{selectedHotel?.name}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Room type</dt>
                    <dd className="mt-1 font-semibold text-foreground">{effectiveForm.name || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Room size</dt>
                    <dd className="mt-1 font-semibold text-foreground">{effectiveForm.roomSizeSquareMeters || "—"} m²</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Guest capacity</dt>
                    <dd className="mt-1 font-semibold text-foreground">{effectiveForm.capacity} guests</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Beds</dt>
                    <dd className="mt-1 font-semibold text-foreground">
                      {(effectiveForm.beds ?? []).map((bed) => `${bed.quantity} × ${bed.bedType}`).join(", ") || "None selected"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Amenities</dt>
                    <dd className="mt-1 font-semibold text-foreground">
                      {(effectiveForm.amenities ?? []).join(", ") || "None selected"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Physical rooms</dt>
                    <dd className="mt-1 font-semibold text-foreground">{roomType?.physicalRoomCount ?? 0}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Nightly price</dt>
                    <dd className="mt-1 font-semibold text-foreground">{PAYMENT_CURRENCY} {effectiveForm.pricePerNight}</dd>
                  </div>
                </dl>
              )}

              {activeSection === "pricing" && (
                <div className="mt-5 grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(220px,0.45fr)]">
                  <div className="max-w-md">
                    <FormField
                      label={`Price Per Night (${PAYMENT_CURRENCY})`}
                      htmlFor="room-type-price"
                      labelClassName="mb-2 block text-[10px] font-bold text-muted-foreground"
                    >
                      <FormInput
                        id="room-type-price"
                        type="number"
                        min={0.01}
                        max={99999999.99}
                        step="0.01"
                        value={effectiveForm.pricePerNight}
                        onChange={(event) => updateField("pricePerNight", Number(event.target.value))}
                        required
                        autoFocus
                      />
                    </FormField>
                  </div>
                  {roomTypeId && (
                    <div className="rounded-[10px] border border-border bg-background p-4">
                      <p className="text-[9px] font-bold uppercase text-muted-foreground">
                        Physical units
                      </p>
                      <p className="mt-2 text-[20px] font-bold text-foreground">
                        {roomType?.physicalRoomCount ?? 0}
                      </p>
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        {roomType?.activeRoomCount ?? 0} active
                      </p>
                      <Link
                        to={roomManagementPath(roomTypeId)}
                        className="mt-3 inline-flex h-8 items-center rounded-[7px] border border-border bg-card px-3 text-[10px] font-bold text-muted-foreground hover:bg-brand-subtle"
                      >
                        Manage Units
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </form>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <Link
                  to={`${routes.roomTypes}?hotelId=${encodeURIComponent(effectiveForm.hotelId)}`}
                  className="inline-flex min-h-10 items-center rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-background"
                >
                  Back
                </Link>
                <span className="text-[11px] text-muted-foreground">
                  {activeSection === "general"
                    ? "Step 1 of 6"
                    : activeSection === "beds"
                      ? "Step 2 of 6"
                      : activeSection === "amenities"
                        ? "Step 3 of 6"
                        : activeSection === "images"
                          ? "Step 4 of 6"
                          : activeSection === "pricing"
                            ? "Step 5 of 6"
                            : "Step 6 of 6"}
                </span>
                <button
                  form="room-type-editor"
                  type="submit"
                  disabled={saving || (!isEditing && !effectiveForm.hotelId)}
                  className="inline-flex min-h-10 items-center rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-5 py-2 text-xs font-semibold text-white hover:bg-brand-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : isEditing
                      ? "Save Changes"
                      : "Create Room Type"}
                </button>
              </div>
            </section>
          </>
        )}
    </div>
  );
}
