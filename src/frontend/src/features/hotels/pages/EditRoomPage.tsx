import { useCallback, useState } from "react";
import type { FormEvent } from "react";
import { Link, useParams } from "react-router";

import ErrorMessage from "../../../shared/components/ErrorMessage";
import LoadingState from "../../../shared/components/LoadingState";
import FormField from "../../../shared/components/FormField";
import FormInput from "../../../shared/components/FormInput";
import PropertyManagementHeader from "../components/PropertyManagementHeader";
import ConfirmDialog from "../../../shared/components/ConfirmDialog";
import { getHotelById, getRoomTypeById } from "../api/hotelService";
import {
  getRoom,
  toggleRoomStatus,
  updateRoom,
} from "../api/roomService";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { getErrorMessage } from "../../../shared/lib/getErrorMessage";
import { roomManagementPath } from "../../../shared/routing/routes";
import type { Hotel } from "../types/hotel";
import type { Room } from "../types/room";
import type { RoomType } from "../types/roomType";

export default function EditRoomPage() {
  const { roomTypeId, roomId } = useParams<{
    roomTypeId: string;
    roomId: string;
  }>();
  const [roomNumber, setRoomNumber] = useState<string | null>(null);
  const [floor, setFloor] = useState<number | null>(null);
  const [savedStatus, setSavedStatus] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [showArchiveDialog, setShowArchiveDialog] = useState(false);

  const fetchData = useCallback(async () => {
    if (!roomTypeId || !roomId) throw new Error("Room route parameters are missing.");
    const [roomType, room] = await Promise.all([
      getRoomTypeById(roomTypeId),
      getRoom(roomId),
    ]);
    if (room.roomTypeId !== roomTypeId) {
      throw new Error("This room does not belong to the selected room type.");
    }
    const hotel = await getHotelById(roomType.hotelId);
    return { roomType, room, hotel };
  }, [roomId, roomTypeId]);

  const state = useAsyncData<{
    roomType: RoomType;
    room: Room;
    hotel: Hotel;
  } | null>({
    fetchData,
    fallbackError: "Failed to load room details.",
    initialData: null,
  });

  if (state.loading) {
    return <LoadingState message="Loading room details..." />;
  }

  const room = state.data?.room;
  const roomType = state.data?.roomType;
  const hotel = state.data?.hotel;
  if (state.error || !room || !roomType || !hotel || !roomTypeId || !roomId) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <ErrorMessage message={state.error || "Room details not found."} />
      </div>
    );
  }

  const activeRoomTypeId = roomTypeId;
  const activeRoomId = roomId;
  const currentNumber = roomNumber ?? room.roomNumber;
  const currentFloor = floor ?? room.floor;
  const currentStatus = savedStatus ?? room.isActive;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError("");
    setSuccessMessage("");

    if (!currentNumber.trim()) {
      setSubmitError("Room number is required.");
      return;
    }
    if (Number(currentFloor) < 0) {
      setSubmitError("Floor cannot be negative.");
      return;
    }

    setSaving(true);
    try {
      await updateRoom(activeRoomId, {
        roomNumber: currentNumber.trim(),
        floor: Number(currentFloor),
      });
      setSuccessMessage("Room updated successfully.");
    } catch (error) {
      setSubmitError(getErrorMessage(error, "Failed to update room."));
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange() {
    setShowArchiveDialog(false);
    setSubmitError("");
    setSuccessMessage("");
    setSaving(true);
    try {
      await toggleRoomStatus(activeRoomId);
      setSavedStatus(!currentStatus);
      setSuccessMessage(
        currentStatus
          ? "Room archived successfully."
          : "Room activated successfully.",
      );
    } catch (error) {
      setSubmitError(getErrorMessage(error, "Failed to update room status."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <PropertyManagementHeader
        title={`Edit Room ${roomNumber || room.roomNumber}`}
        description={`${roomType.name} · Floor ${currentFloor} · ${hotel.name}`}
        action={
          <div className="flex items-center gap-3">
            <Link
              to={roomManagementPath(activeRoomTypeId)}
              className="inline-flex min-h-10 items-center rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-background"
            >
              Cancel
            </Link>
            <button
              form="edit-room-form"
              type="submit"
              disabled={saving}
              className="inline-flex min-h-10 items-center rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-5 py-2 text-xs font-semibold text-white hover:bg-brand-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        }
      />

      {(submitError || successMessage) && (
        <div className="mb-4">
          {submitError ? (
            <ErrorMessage message={submitError} />
          ) : (
            <p
              role="status"
              className="rounded-lg border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950 px-4 py-3 text-sm text-green-700 dark:text-green-200"
            >
              {successMessage}
            </p>
          )}
        </div>
      )}

      <form id="edit-room-form" onSubmit={handleSubmit}>
        <section className="rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-6">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Room Identification &amp; Assignment
          </h2>
          <div className="mt-5">
            <FormField
              label="Assigned Room Type"
              htmlFor="edit-room-type"
              labelClassName="mb-2 block text-xs font-medium text-muted-foreground"
            >
              <input
                id="edit-room-type"
                value={`${roomType.name} (${roomType.maximumAdults ?? roomType.capacity} adults)`}
                readOnly
                className="field-control"
              />
            </FormField>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <FormField
                label="Room Number"
                htmlFor="edit-room-number"
                labelClassName="mb-2 block text-xs font-medium text-muted-foreground"
              >
                <FormInput
                  id="edit-room-number"
                  value={currentNumber}
                  onChange={(event) => setRoomNumber(event.target.value)}
                  required
                />
              </FormField>
              <FormField
                label="Floor"
                htmlFor="edit-room-floor"
                labelClassName="mb-2 block text-xs font-medium text-muted-foreground"
              >
                <FormInput
                  id="edit-room-floor"
                  type="number"
                  min={0}
                  value={currentFloor}
                  onChange={(event) => setFloor(Number(event.target.value))}
                  required
                />
              </FormField>
            </div>
          </div>
        </section>

        <section className="mt-4 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-6">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Operational &amp; Housekeeping Status
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">
                Operational Status
              </p>
              <div className={`flex h-12 items-center rounded-[10px] border px-3 text-sm ${
                currentStatus
                  ? "border-border bg-background text-green-800 dark:text-green-200"
                  : "border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-200"
              }`}>
                {currentStatus ? "Available (Bookable)" : "Archived"}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">
                Housekeeping Status
              </p>
              <div className="flex h-12 items-center rounded-[10px] border border-border bg-background px-3 text-sm text-muted-foreground">
                Clean &amp; Inspected
              </div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {["Connecting Door", "Wheelchair Accessible", "Smoking Permitted"].map(
              (feature) => (
                <span
                  key={feature}
                  className="rounded-full border border-border px-3 py-2 text-[11px] font-medium text-muted-foreground"
                >
                  {feature}
                </span>
              ),
            )}
          </div>
        </section>

        <section className={`mt-4 rounded-xl border p-4 sm:p-5 ${
          currentStatus
            ? "border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950"
            : "border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950"
        }`}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className={`text-sm font-semibold ${
                currentStatus ? "text-red-700 dark:text-red-200" : "text-green-700 dark:text-green-200"
              }`}>
                {currentStatus
                  ? `Decommission Room ${currentNumber}`
                  : `Activate Room ${currentNumber}`}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {currentStatus
                  ? "Remove this physical room from future inventory without affecting past reservation records."
                  : "Make this physical room available for future reservations again."}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                currentStatus
                  ? setShowArchiveDialog(true)
                  : void handleStatusChange()
              }
              disabled={saving}
              className={`h-9 rounded-lg border px-3 text-[11px] font-bold disabled:opacity-50 ${
                currentStatus
                  ? "border-red-300 dark:border-red-800 bg-card text-red-700 dark:text-red-200 hover:bg-red-50 dark:hover:bg-red-950"
                  : "border-green-300 dark:border-green-800 bg-card text-green-700 dark:text-green-200 hover:bg-green-50 dark:hover:bg-green-950"
              }`}
            >
              {currentStatus ? "Archive Room" : "Activate Room"}
            </button>
          </div>
        </section>
      </form>

      <ConfirmDialog
        open={showArchiveDialog}
        title={`Archive room ${currentNumber}?`}
        description="The room will be removed from future inventory. Past reservation records will remain unchanged."
        confirmLabel="Archive room"
        tone="danger"
        onCancel={() => setShowArchiveDialog(false)}
        onConfirm={() => void handleStatusChange()}
      />
    </div>
  );
}
