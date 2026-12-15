import { useState } from "react";
import type { FormEvent } from "react";
import ErrorMessage from "../../../components/ErrorMessage";
import FormField from "../../../components/FormField";
import FormInput from "../../../components/FormInput";
import ModalShell from "../../../components/ModalShell";

import type {
  Room,
  CreateRoomRequest,
  UpdateRoomRequest,
} from "../../../types/room";

interface RoomFormModalProps {
  roomTypeId: string;
  room: Room | null;
  saving: boolean;
  onClose: () => void;
  onCreate: (data: CreateRoomRequest) => Promise<void>;
  onUpdate: (roomId: string, data: UpdateRoomRequest) => Promise<void>;
}

export default function RoomFormModal(props: RoomFormModalProps) {
  const { room } = props;

  return <RoomForm key={room?.id ?? "new"} {...props} />;
}

function RoomForm({
  roomTypeId,
  room,
  saving,
  onClose,
  onCreate,
  onUpdate,
}: RoomFormModalProps) {
  const [roomNumber, setRoomNumber] = useState(() => room?.roomNumber ?? "");
  const [floor, setFloor] = useState(() => room?.floor ?? 0);
  const [error, setError] = useState("");

  const isEditing = room !== null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!roomNumber.trim()) {
      setError("Room number is required.");
      return;
    }

    if (floor < 0) {
      setError("Floor cannot be negative.");
      return;
    }

    try {
      setError("");

      const data = {
        roomNumber: roomNumber.trim(),
        floor,
      };

      if (room) {
        await onUpdate(room.id, data);
      } else {
        await onCreate({ roomTypeId, ...data });
      }

      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  const inputClass =
    "w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-orange-500";
  const labelClass = "mb-1 block text-sm font-medium text-slate-700";

  return (
    <ModalShell
      aria-labelledby="room-form-title"
      onEscapeKeyDown={onClose}
    >
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <h2 id="room-form-title" className="text-xl font-semibold text-slate-900">
          {isEditing ? "Edit Room" : "Add Room"}
        </h2>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <FormField label="Room Number" labelClassName={labelClass}>
            <FormInput
              type="text"
              value={roomNumber}
              onChange={(e) => setRoomNumber(e.target.value)}
              required
              className={inputClass}
              placeholder="e.g. 101"
            />
          </FormField>

          <FormField label="Floor" labelClassName={labelClass}>
            <FormInput
              type="number"
              min="0"
              value={floor}
              onChange={(e) => setFloor(Number(e.target.value))}
              required
              className={inputClass}
            />
          </FormField>

          {error && (
            <ErrorMessage message={error} className="text-sm text-red-600" />
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Create Room"}
            </button>
          </div>
        </form>
      </div>
    </ModalShell>
  );
}
