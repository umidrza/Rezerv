import { useCallback, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";

import ErrorMessage from "../../../shared/components/ErrorMessage";
import LoadingState from "../../../shared/components/LoadingState";
import FormField from "../../../shared/components/FormField";
import FormInput from "../../../shared/components/FormInput";
import PropertyManagementHeader from "../components/PropertyManagementHeader";
import { getRoomTypeById } from "../api/hotelService";
import { createRoom, getRoomsByRoomType } from "../api/roomService";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { getErrorMessage } from "../../../shared/lib/getErrorMessage";
import { roomManagementPath } from "../../../shared/routing/routes";
import type { Room } from "../types/room";
import type { RoomType } from "../types/roomType";

type CreationMode = "single" | "bulk";

function getBulkProgressStorageKey(roomTypeId: string): string {
  return `rezerv:add-room-bulk-progress:${roomTypeId}`;
}

function readCompletedNumbers(
  storageKey: string,
  batchKey: string,
  requestedNumbers: string[],
): string[] {
  const storedProgress = window.sessionStorage.getItem(storageKey);
  if (!storedProgress) return [];

  const separatorIndex = storedProgress.indexOf("|");
  if (separatorIndex < 0) {
    throw new Error("Saved bulk room progress is invalid.");
  }

  const storedBatchKey = storedProgress.slice(0, separatorIndex);
  if (storedBatchKey !== batchKey) return [];

  return storedProgress
    .slice(separatorIndex + 1)
    .split(",")
    .filter((number) => requestedNumbers.includes(number));
}

export default function AddRoomPage() {
  const { roomTypeId } = useParams<{ roomTypeId: string }>();
  const navigate = useNavigate();
  const [creationMode, setCreationMode] = useState<CreationMode>("single");
  const [roomNumber, setRoomNumber] = useState("");
  const [floor, setFloor] = useState(1);
  const [bulkStart, setBulkStart] = useState("");
  const [bulkEnd, setBulkEnd] = useState("");
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [creationProgress, setCreationProgress] = useState("");
  const [completedBatch, setCompletedBatch] = useState<{
    key: string;
    roomNumbers: string[];
  } | null>(null);

  const fetchData = useCallback(async () => {
    if (!roomTypeId) throw new Error("Room type ID is missing.");
    const [roomType, rooms] = await Promise.all([
      getRoomTypeById(roomTypeId),
      getRoomsByRoomType(roomTypeId),
    ]);
    return { roomType, rooms };
  }, [roomTypeId]);

  const state = useAsyncData<{
    roomType: RoomType;
    rooms: Room[];
  } | null>({
    fetchData,
    fallbackError: "Failed to load room details.",
    initialData: null,
  });

  if (state.loading) {
    return <LoadingState message="Loading room setup..." />;
  }

  const roomType = state.data?.roomType;
  const existingRooms = state.data?.rooms ?? [];
  if (state.error || !roomType || !roomTypeId) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <ErrorMessage message={state.error || "Room type not found."} />
      </div>
    );
  }
  const activeRoomTypeId = roomTypeId;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError("");

    const roomNumbers: string[] = [];

    if (creationMode === "single") {
      if (!roomNumber.trim()) {
        setSubmitError("Room number is required.");
        return;
      }
      roomNumbers.push(roomNumber.trim());
    } else {
      const start = Number(bulkStart);
      const end = Number(bulkEnd);
      if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start) {
        setSubmitError("Enter a valid room number range.");
        return;
      }
      if (end - start + 1 > 100) {
        setSubmitError("Create at most 100 rooms at once.");
        return;
      }
      for (let number = start; number <= end; number += 1) {
        roomNumbers.push(String(number));
      }
    }

    if (floor < 0) {
      setSubmitError("Floor cannot be negative.");
      return;
    }

    const batchKey = `${activeRoomTypeId}:${creationMode}:${floor}:${roomNumbers.join(",")}`;
    const completedNumbers = new Set(
      completedBatch?.key === batchKey ? completedBatch.roomNumbers : [],
    );
    const storageKey = getBulkProgressStorageKey(activeRoomTypeId);
    if (creationMode === "bulk") {
      try {
        for (const number of readCompletedNumbers(
          storageKey,
          batchKey,
          roomNumbers,
        )) {
          completedNumbers.add(number);
        }
      } catch (error) {
        setSubmitError(
          getErrorMessage(error, "Unable to restore bulk room progress."),
        );
        return;
      }
    }

    const duplicateNumbers = roomNumbers.filter(
      (number) =>
        !completedNumbers.has(number) &&
        existingRooms.some(
          (room) =>
            room.roomNumber.trim().toLowerCase() === number.toLowerCase(),
        ),
    );
    if (duplicateNumbers.length > 0) {
      setSubmitError(`Room ${duplicateNumbers[0]} already exists.`);
      return;
    }

    setSaving(true);
    setCreationProgress(
      creationMode === "bulk"
        ? `Creating ${roomNumbers.length} rooms...`
        : "",
    );
    try {
      for (const [index, number] of roomNumbers.entries()) {
        if (completedNumbers.has(number)) continue;
        if (creationMode === "bulk") {
          setCreationProgress(
            `Creating room ${index + 1} of ${roomNumbers.length}...`,
          );
        }
        try {
          await createRoom({
            roomTypeId: activeRoomTypeId,
            roomNumber: number,
            floor,
          });
        } catch (error) {
          if (creationMode !== "bulk") throw error;

          setSubmitError(
            `Created ${completedNumbers.size} of ${roomNumbers.length} rooms. Room ${number} failed: ${getErrorMessage(error, "Failed to create room.")} Retry to continue; confirmed rooms will be skipped.`,
          );
          return;
        }
        completedNumbers.add(number);
        if (creationMode === "bulk") {
          const completedRoomNumbers = [...completedNumbers];
          setCompletedBatch({
            key: batchKey,
            roomNumbers: completedRoomNumbers,
          });
          try {
            window.sessionStorage.setItem(
              storageKey,
              `${batchKey}|${completedRoomNumbers.join(",")}`,
            );
          } catch (error) {
            setSubmitError(
              `Room ${number} was created, but retry progress could not be saved. ${getErrorMessage(error, "Storage is unavailable.")}`,
            );
            return;
          }
          setCreationProgress(
            `Created ${completedNumbers.size} of ${roomNumbers.length} rooms.`,
          );
        }
      }
      navigate(roomManagementPath(activeRoomTypeId));
    } catch (error) {
      setSubmitError(getErrorMessage(error, "Failed to create room."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <PropertyManagementHeader
        title={creationMode === "single" ? "Add Room" : "Add Rooms"}
        description={`Register a physical room unit under the ${roomType.name} room category at this hotel.`}
        action={
          <div className="flex items-center gap-3">
            <Link
              to={roomManagementPath(activeRoomTypeId)}
              aria-disabled={saving}
              tabIndex={saving ? -1 : undefined}
              onClick={(event) => {
                if (saving) event.preventDefault();
              }}
              className="inline-flex min-h-10 items-center rounded-lg border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-background"
            >
              Cancel
            </Link>
            <button
              form="add-room-form"
              type="submit"
              disabled={saving}
              className="inline-flex min-h-10 items-center rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-5 py-2 text-xs font-semibold text-white hover:bg-brand-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Creating..."
                : creationMode === "single"
                  ? "Create Room"
                  : "Create Rooms"}
            </button>
          </div>
        }
      />

      <section
        aria-label="Room creation mode"
        className="mb-4 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Creation Mode</h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Add one specific room number or generate a consecutive room range.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-border bg-background p-1">
            <button
              type="button"
              aria-pressed={creationMode === "single"}
              disabled={saving}
              onClick={() => setCreationMode("single")}
              className={`h-8 rounded-md px-3 text-[11px] font-semibold ${
                creationMode === "single"
                  ? "bg-brand-primary dark:text-brand-primary-foreground text-white"
                  : "text-muted-foreground hover:bg-surface-hover"
              }`}
            >
              Single Room
            </button>
            <button
              type="button"
              aria-pressed={creationMode === "bulk"}
              disabled={saving}
              onClick={() => setCreationMode("bulk")}
              className={`h-8 rounded-md px-3 text-[11px] font-semibold ${
                creationMode === "bulk"
                  ? "bg-brand-primary dark:text-brand-primary-foreground text-white"
                  : "text-muted-foreground hover:bg-surface-hover"
              }`}
            >
              Bulk Range
            </button>
          </div>
        </div>
      </section>

      <form id="add-room-form" onSubmit={handleSubmit}>
        {submitError && (
          <div className="mb-4">
            <ErrorMessage message={submitError} />
          </div>
        )}
        {creationProgress && creationMode === "bulk" && (
          <p role="status" className="mb-4 text-sm text-muted-foreground">
            {creationProgress}
          </p>
        )}

        <section className="rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-6">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Room Identification &amp; Category
          </h2>
          <div className="mt-5">
            <FormField
              label="Assigned Room Type"
              htmlFor="room-type"
              labelClassName="mb-2 block text-xs font-medium text-muted-foreground"
            >
              <input
                id="room-type"
                value={`${roomType.name} (${roomType.maximumAdults ?? roomType.capacity} adults)`}
                readOnly
                className="field-control"
              />
            </FormField>

            {creationMode === "single" ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Room Number / Code"
                  htmlFor="room-number"
                  labelClassName="mb-2 block text-xs font-medium text-muted-foreground"
                >
                  <FormInput
                    id="room-number"
                    value={roomNumber}
                    onChange={(event) => setRoomNumber(event.target.value)}
                    placeholder="e.g. 809"
                    required
                    disabled={saving}
                  />
                </FormField>
                <FormField
                  label="Floor"
                  htmlFor="room-floor"
                  labelClassName="mb-2 block text-xs font-medium text-muted-foreground"
                >
                  <FormInput
                    id="room-floor"
                    type="number"
                    min={0}
                    value={floor}
                    onChange={(event) => setFloor(Number(event.target.value))}
                    required
                    disabled={saving}
                  />
                </FormField>
              </div>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <FormField
                  label="First Room Number"
                  htmlFor="bulk-start"
                  labelClassName="mb-2 block text-xs font-medium text-muted-foreground"
                >
                  <FormInput
                    id="bulk-start"
                    type="number"
                    min={0}
                    value={bulkStart}
                    onChange={(event) => setBulkStart(event.target.value)}
                    placeholder="801"
                    required
                    disabled={saving}
                  />
                </FormField>
                <FormField
                  label="Last Room Number"
                  htmlFor="bulk-end"
                  labelClassName="mb-2 block text-xs font-medium text-muted-foreground"
                >
                  <FormInput
                    id="bulk-end"
                    type="number"
                    min={0}
                    value={bulkEnd}
                    onChange={(event) => setBulkEnd(event.target.value)}
                    placeholder="810"
                    required
                    disabled={saving}
                  />
                </FormField>
                <FormField
                  label="Floor"
                  htmlFor="bulk-floor"
                  labelClassName="mb-2 block text-xs font-medium text-muted-foreground"
                >
                  <FormInput
                    id="bulk-floor"
                    type="number"
                    min={0}
                    value={floor}
                    onChange={(event) => setFloor(Number(event.target.value))}
                    required
                    disabled={saving}
                  />
                </FormField>
              </div>
            )}
          </div>
        </section>

        <section className="mt-4 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-6">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Initial Status &amp; Features
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">
                Operational Status
              </p>
              <div className="flex h-12 items-center rounded-[10px] border border-border bg-background px-3 text-sm text-muted-foreground">
                Available (Bookable)
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">
                Room Category
              </p>
              <div className="flex h-12 items-center rounded-[10px] border border-border bg-background px-3 text-sm text-muted-foreground">
                {roomType.name}
              </div>
            </div>
          </div>
        </section>
      </form>
    </div>
  );
}

