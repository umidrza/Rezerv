import FormField from "../../../shared/components/FormField";
import FormInput from "../../../shared/components/FormInput";
import { Link } from "react-router";
import { PAYMENT_CURRENCY } from "../../../shared/lib/formatCurrency";
import { amenityOptions, bedTypes } from "../constants/roomTypeOptions";
import { roomManagementPath } from "../../../shared/routing/routes";
import type {
  CreateRoomTypeRequest,
  RoomType,
} from "../types/roomType";

export default function RoomTypeEditorSections({
  activeSection,
  form,
  roomType,
  roomTypeId,
  selectedHotelName,
  onFieldChange,
}: {
  activeSection: string;
  form: CreateRoomTypeRequest;
  roomType: RoomType;
  roomTypeId: string;
  selectedHotelName?: string;
  onFieldChange: <K extends keyof CreateRoomTypeRequest>(
    key: K,
    value: CreateRoomTypeRequest[K],
  ) => void;
}) {
  return (
    <>
      {activeSection === "general" && (
        <div className="mt-5">
          <FormField
            label="Room Type Name"
            htmlFor="room-type-name"
            labelClassName="mb-2 block text-[10px] font-bold text-muted-foreground"
          >
            <FormInput
              id="room-type-name"
              value={form.name}
              onChange={(event) => onFieldChange("name", event.target.value)}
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
                value={(form.name || "ROOM")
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
                value={(roomType.activeRoomCount ?? 0) === 0 ? "inactive" : "active"}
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
                value={form.roomSizeSquareMeters ?? ""}
                onChange={(event) =>
                  onFieldChange(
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
                value={form.capacity}
                onChange={(event) =>
                  onFieldChange("capacity", Number(event.target.value))
                }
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
                value={form.description}
                onChange={(event) =>
                  onFieldChange("description", event.target.value)
                }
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
                value={form.pricePerNight}
                onChange={(event) =>
                  onFieldChange("pricePerNight", Number(event.target.value))
                }
                required
              />
            </FormField>
          </div>
        </div>
      )}

      {activeSection === "beds" && (
        <div className="mt-5 space-y-4">
          <div className="space-y-3">
            {(form.beds ?? []).map((bed, index) => (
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
                      onFieldChange(
                        "beds",
                        (form.beds ?? []).map((item, itemIndex) =>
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
                      onFieldChange(
                        "beds",
                        (form.beds ?? []).map((item, itemIndex) =>
                          itemIndex === index
                            ? {
                                ...item,
                                quantity: Number(event.target.value),
                              }
                            : item,
                        ),
                      )
                    }
                  />
                </FormField>
                <button
                  type="button"
                  onClick={() =>
                    onFieldChange(
                      "beds",
                      (form.beds ?? []).filter(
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
              onFieldChange("beds", [
                ...(form.beds ?? []),
                { bedType: "Queen", quantity: 1 },
              ])
            }
            className="h-9 rounded-[8px] border border-border px-3 text-[10px] font-bold text-muted-foreground hover:bg-background"
          >
            Add Bed Configuration
          </button>
          <Link
            to={roomManagementPath(roomTypeId)}
            className="ml-2 inline-flex h-9 items-center rounded-[8px] bg-brand-subtle px-3 text-[10px] font-bold text-brand-accent-text hover:bg-brand-subtle"
          >
            Manage Physical Units
          </Link>
        </div>
      )}

      {activeSection === "amenities" && (
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {amenityOptions.map((amenity) => {
            const checked = (form.amenities ?? []).includes(amenity);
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
                    onFieldChange(
                      "amenities",
                      checked
                        ? (form.amenities ?? []).filter(
                            (item) => item !== amenity,
                          )
                        : [...(form.amenities ?? []), amenity],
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
                Open Room Management to upload, reorder, or set primary room
                images.
              </p>
              <Link
                to={roomManagementPath(roomTypeId)}
                className="mt-3 inline-flex h-9 items-center rounded-[8px] bg-brand-primary dark:text-brand-primary-foreground px-4 text-[10px] font-bold text-white hover:bg-brand-primary-dark"
              >
                Manage Room Images
              </Link>
            </div>
          </div>
        </div>
      )}

      {activeSection === "review" && (
        <dl className="mt-5 grid gap-3 rounded-lg border border-border p-4 text-xs sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Hotel</dt>
            <dd className="mt-1 font-semibold text-foreground">
              {selectedHotelName}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Room type</dt>
            <dd className="mt-1 font-semibold text-foreground">
              {form.name || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Room size</dt>
            <dd className="mt-1 font-semibold text-foreground">
              {form.roomSizeSquareMeters || "—"} m²
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Guest capacity</dt>
            <dd className="mt-1 font-semibold text-foreground">
              {form.capacity} guests
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Beds</dt>
            <dd className="mt-1 font-semibold text-foreground">
              {(form.beds ?? [])
                .map((bed) => `${bed.quantity} × ${bed.bedType}`)
                .join(", ") || "None selected"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Amenities</dt>
            <dd className="mt-1 font-semibold text-foreground">
              {(form.amenities ?? []).join(", ") || "None selected"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Physical rooms</dt>
            <dd className="mt-1 font-semibold text-foreground">
              {roomType.physicalRoomCount ?? 0}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Nightly price</dt>
            <dd className="mt-1 font-semibold text-foreground">
              {PAYMENT_CURRENCY} {form.pricePerNight}
            </dd>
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
                value={form.pricePerNight}
                onChange={(event) =>
                  onFieldChange("pricePerNight", Number(event.target.value))
                }
                required
                autoFocus
              />
            </FormField>
          </div>
          <div className="rounded-[10px] border border-border bg-background p-4">
            <p className="text-[9px] font-bold uppercase text-muted-foreground">
              Physical units
            </p>
            <p className="mt-2 text-[20px] font-bold text-foreground">
              {roomType.physicalRoomCount ?? 0}
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground">
              {roomType.activeRoomCount ?? 0} active
            </p>
            <Link
              to={roomManagementPath(roomTypeId)}
              className="mt-3 inline-flex h-8 items-center rounded-[7px] border border-border bg-card px-3 text-[10px] font-bold text-muted-foreground hover:bg-brand-subtle"
            >
              Manage Units
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
