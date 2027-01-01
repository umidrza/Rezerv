import { useCallback, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import LoadingState from "../../../shared/components/LoadingState";
import RoomTypeEditorSections from "../components/RoomTypeEditorSections";
import PropertyManagementHeader from "../components/PropertyManagementHeader";
import { getRoomTypeById, updateRoomType } from "../api/hotelService";
import { useMyHotels } from "../hooks/useMyHotels";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { getErrorMessage } from "../../../shared/lib/getErrorMessage";
import { routes } from "../../../shared/routing/routes";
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

export default function RoomTypeEditorPage() {
  const { roomTypeId } = useParams();
  const [searchParams] = useSearchParams();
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
    enabled: Boolean(roomTypeId),
  });

  const formKey = roomTypeId ?? "";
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
    : emptyForm;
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
      if (!roomTypeId) {
        setSubmitError("Room type not found.");
        return;
      }
      const saved = await updateRoomType(roomTypeId, request);
      navigate(`${routes.roomTypes}?hotelId=${encodeURIComponent(saved.hotelId)}`);
    } catch (error) {
      setSubmitError(
        getErrorMessage(
          error,
          "Failed to update room type.",
        ),
      );
    } finally {
      setSaving(false);
    }
  }

  if (hotelsLoading || roomTypeLoading) {
    return <LoadingState message="Loading room type..." />;
  }

  if (!roomTypeId || !roomType) {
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
              : "Edit Room Type";

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <PropertyManagementHeader
        title={title}
        description={
          `${roomType.name} · ${selectedHotel?.name ?? "The hotel"}${roomType.roomSizeSquareMeters ? ` · ${roomType.roomSizeSquareMeters} m²` : ""}`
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
                  const to = `/room-types/${encodeURIComponent(roomTypeId)}/edit${query}`;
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

              <RoomTypeEditorSections
                activeSection={activeSection}
                form={effectiveForm}
                roomType={roomType}
                roomTypeId={roomTypeId}
                selectedHotelName={selectedHotel?.name}
                onFieldChange={updateField}
              />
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
                  disabled={saving}
                  className="inline-flex min-h-10 items-center rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-5 py-2 text-xs font-semibold text-white hover:bg-brand-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : "Save Changes"}
                </button>
              </div>
          </section>
        </>
    </div>
  );
}
