import { useState } from "react";
import type { FormEvent } from "react";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import FormField from "../../../shared/components/FormField";
import FormInput from "../../../shared/components/FormInput";
import ModalShell from "../../../shared/components/ModalShell";
import ModalFormActions from "../../../shared/components/ui/ModalFormActions";
import { getErrorMessage } from "../../../shared/lib/getErrorMessage";

import type {
  Room,
  CreateRoomRequest,
  UpdateRoomRequest,
} from "../types/room";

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
      setError(getErrorMessage(err, "Something went wrong."));
    }
  }

  const inputClass = "field-control";
  const labelClass = "mb-2 block text-sm font-medium text-foreground";

  return (
    <ModalShell
      aria-labelledby="room-form-title"
      onEscapeKeyDown={onClose}
    >
      <div className="w-full max-w-md rounded-xl bg-card p-5 shadow-xl sm:p-6">
        <h2 id="room-form-title" className="text-xl font-semibold text-foreground">
          {isEditing ? "Edit Room" : "Add Room"}
        </h2>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <FormField label="Room Number" htmlFor="room-number" labelClassName={labelClass}>
            <FormInput
              id="room-number"
              type="text"
              value={roomNumber}
              onChange={(e) => setRoomNumber(e.target.value)}
              required
              className={inputClass}
              placeholder="e.g. 101"
            />
          </FormField>

          <FormField label="Floor" htmlFor="room-floor" labelClassName={labelClass}>
            <FormInput
              id="room-floor"
              type="number"
              min="0"
              value={floor}
              onChange={(e) => setFloor(Number(e.target.value))}
              required
              className={inputClass}
            />
          </FormField>

          {error && (
            <ErrorMessage message={error} className="text-sm text-red-600 dark:text-red-300" />
          )}

          <ModalFormActions
            saving={saving}
            onCancel={onClose}
            submitLabel={isEditing ? "Save Changes" : "Create Room"}
          />
        </form>
      </div>
    </ModalShell>
  );
}
