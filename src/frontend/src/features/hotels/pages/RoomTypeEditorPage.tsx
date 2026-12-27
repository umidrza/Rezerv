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
};

export default function RoomTypeEditorPage() {
  const { roomTypeId } = useParams();
  const [searchParams] = useSearchParams();
  const requestedHotelId = searchParams.get("hotelId") ?? "";
  const isEditing = Boolean(roomTypeId);
  const pricingOnly = searchParams.get("focus") === "price";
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
    };

    if (!request.name) {
      setSubmitError("Room type name is required.");
      return;
    }

    setSaving(true);
    try {
      const saved = isEditing && roomTypeId
        ? await updateRoomType(roomTypeId, request)
        : await createRoomType({ ...request, hotelId: effectiveForm.hotelId });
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
  const title = pricingOnly ? "Pricing" : isEditing ? "Edit Room Type" : "Add Room Type";

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <PropertyManagementHeader
        title={title}
        description={
          isEditing
            ? `Update ${roomType?.name} at ${selectedHotel?.name ?? "your hotel"}.`
            : "Create a sellable room category, then add its physical rooms."
        }
        action={
          <Link
            to={`${routes.roomTypes}?hotelId=${encodeURIComponent(effectiveForm.hotelId)}`}
            className="text-xs font-semibold text-[#783200] hover:text-[#c84b09] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c84b09]"
          >
            Back to Room Types
          </Link>
        }
      />

      {(hotelsError || roomTypeError) && (
        <div className="mb-4">
          <ErrorMessage message={hotelsError || roomTypeError} />
        </div>
      )}

      {!isEditing && hotels.length === 0 ? (
        <div className="rounded-xl border border-[#e4e4e7] bg-white p-6 text-sm text-[#52525b]">
          Add or get assigned to a hotel before creating a room type.
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-xl border border-[#e4e4e7] bg-white p-5 shadow-sm sm:p-7"
        >
          {!isEditing && (
            <FormField label="Hotel" htmlFor="room-type-hotel" labelClassName="mb-2 block text-sm font-medium text-[#3f3f46]">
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

          {!pricingOnly && (
            <>
              <FormField label="Room Type Name" htmlFor="room-type-name" labelClassName="mb-2 block text-sm font-medium text-[#3f3f46]">
                <FormInput
                  id="room-type-name"
                  value={effectiveForm.name}
                  onChange={(event) => updateField("name", event.target.value)}
                  maxLength={100}
                  required
                  placeholder="e.g. Executive Suite"
                />
              </FormField>

              <FormField label="Description" htmlFor="room-type-description" labelClassName="mb-2 block text-sm font-medium text-[#3f3f46]">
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

              <FormField label="Maximum Guests" htmlFor="room-type-capacity" labelClassName="mb-2 block text-sm font-medium text-[#3f3f46]">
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
            </>
          )}

          <FormField label={`Price Per Night (${PAYMENT_CURRENCY})`} htmlFor="room-type-price" labelClassName="mb-2 block text-sm font-medium text-[#3f3f46]">
            <FormInput
              id="room-type-price"
              type="number"
              min={0.01}
              max={99999999.99}
              step="0.01"
              value={effectiveForm.pricePerNight}
              onChange={(event) => updateField("pricePerNight", Number(event.target.value))}
              required
              autoFocus={pricingOnly}
            />
          </FormField>

          {submitError && <ErrorMessage message={submitError} />}

          <div className="flex flex-wrap justify-end gap-3 border-t border-[#f4f4f5] pt-4">
            <Link
              to={`${routes.roomTypes}?hotelId=${encodeURIComponent(effectiveForm.hotelId)}`}
              className="inline-flex min-h-10 items-center rounded-lg border border-[#e4e4e7] px-4 py-2 text-xs font-semibold text-[#3f3f46] hover:bg-[#fafafa]"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving || (!isEditing && !effectiveForm.hotelId)}
              className="inline-flex min-h-10 items-center rounded-lg bg-[#c84b09] px-5 py-2 text-xs font-semibold text-white hover:bg-[#a83e06] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c84b09]"
            >
              {saving ? "Saving..." : isEditing ? "Save Changes" : "Create Room Type"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
