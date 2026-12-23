import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import FormField from "../../../components/FormField";
import FormInput from "../../../components/FormInput";
import ModalShell from "../../../components/ModalShell";
import type { Hotel, UpdateHotelRequest } from "../../../types/hotel";

interface EditHotelModalProps {
  hotel: Hotel | null;
  saving: boolean;
  onClose: () => void;
  onSave: (hotelId: string, form: UpdateHotelRequest) => Promise<void>;
}

const getInitialForm = (hotel: Hotel): UpdateHotelRequest => ({
  name: hotel.name,
  description: hotel.description,
  address: hotel.address,
  city: hotel.city,
  country: hotel.country,
  starRating: hotel.starRating,
  primaryImageUrl: hotel.primaryImageUrl ?? "",
});

export default function EditHotelModal({
  hotel,
  saving,
  onClose,
  onSave,
}: EditHotelModalProps) {
  if (!hotel) return null;

  return (
    <EditHotelForm
      key={hotel.id}
      hotel={hotel}
      saving={saving}
      onClose={onClose}
      onSave={onSave}
    />
  );
}

interface EditHotelFormProps {
  hotel: Hotel;
  saving: boolean;
  onClose: () => void;
  onSave: (hotelId: string, form: UpdateHotelRequest) => Promise<void>;
}

function EditHotelForm({ hotel, saving, onClose, onSave }: EditHotelFormProps) {
  const [form, setForm] = useState<UpdateHotelRequest>(() =>
    getInitialForm(hotel),
  );

  function handleChange(
    event: ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: name === "starRating" ? Number(value) : value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSave(hotel.id, form);
  }

  const inputClass = "field-control";
  const labelClass = "mb-2 block text-sm font-medium text-slate-700";

  return (
    <ModalShell
      className="overflow-y-auto"
      aria-labelledby="edit-hotel-title"
      onEscapeKeyDown={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="my-8 w-full max-w-2xl space-y-4 rounded-xl bg-white p-5 shadow-xl sm:p-6"
      >
        <h2 id="edit-hotel-title" className="text-2xl font-bold text-slate-900">Edit Hotel</h2>

        <FormField label="Hotel Name" htmlFor="edit-hotel-name" labelClassName={labelClass}>
          <FormInput
            id="edit-hotel-name"
            name="name"
            value={form.name}
            onChange={handleChange}
            required
            className={inputClass}
          />
        </FormField>

        <FormField label="Description" htmlFor="edit-hotel-description" labelClassName={labelClass}>
          <textarea
            id="edit-hotel-description"
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={3}
            className="field-control h-28 resize-y py-3"
          />
        </FormField>

        <FormField label="Address" htmlFor="edit-hotel-address" labelClassName={labelClass}>
          <FormInput
            id="edit-hotel-address"
            name="address"
            value={form.address}
            onChange={handleChange}
            required
            className={inputClass}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          {(["city", "country"] as const).map((field) => (
            <FormField
              key={field}
              label={field === "city" ? "City" : "Country"}
              htmlFor={`edit-hotel-${field}`}
              labelClassName={labelClass}
            >
              <FormInput
                id={`edit-hotel-${field}`}
                name={field}
                value={form[field]}
                onChange={handleChange}
                required
                className={inputClass}
              />
            </FormField>
          ))}
        </div>

        <FormField label="Star Rating" htmlFor="edit-hotel-rating" labelClassName={labelClass}>
          <select
            id="edit-hotel-rating"
            name="starRating"
            value={form.starRating}
            onChange={handleChange}
            className={inputClass}
          >
            {[1, 2, 3, 4, 5].map((rating) => (
              <option key={rating} value={rating}>
                {rating} Stars
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Primary Image URL" htmlFor="edit-hotel-image-url" labelClassName={labelClass}>
          <FormInput
            id="edit-hotel-image-url"
            name="primaryImageUrl"
            type="url"
            value={form.primaryImageUrl ?? ""}
            onChange={handleChange}
            className={inputClass}
            placeholder="https://example.com/hotel.jpg"
          />
        </FormField>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:gap-3">
          <button
            type="submit"
            disabled={saving}
            className="h-12 flex-1 rounded-lg bg-orange-700 px-4 font-semibold text-white transition hover:bg-orange-800 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="h-12 flex-1 rounded-lg border border-slate-300 px-4 font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
