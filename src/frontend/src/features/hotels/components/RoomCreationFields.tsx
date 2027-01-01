import FormField from "../../../shared/components/FormField";
import FormInput from "../../../shared/components/FormInput";
import type { RoomType } from "../types/roomType";

export type CreationMode = "single" | "bulk";

export default function RoomCreationFields({
  roomType,
  creationMode,
  roomNumber,
  floor,
  bulkStart,
  bulkEnd,
  saving,
  onCreationModeChange,
  onRoomNumberChange,
  onFloorChange,
  onBulkStartChange,
  onBulkEndChange,
}: {
  roomType: RoomType;
  creationMode: CreationMode;
  roomNumber: string;
  floor: number;
  bulkStart: string;
  bulkEnd: string;
  saving: boolean;
  onCreationModeChange: (mode: CreationMode) => void;
  onRoomNumberChange: (roomNumber: string) => void;
  onFloorChange: (floor: number) => void;
  onBulkStartChange: (value: string) => void;
  onBulkEndChange: (value: string) => void;
}) {
  return (
    <>
      <section
        aria-label="Room creation mode"
        className="mb-4 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Creation Mode
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Add one specific room number or generate a consecutive room range.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-border bg-background p-1">
            <button
              type="button"
              aria-pressed={creationMode === "single"}
              disabled={saving}
              onClick={() => onCreationModeChange("single")}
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
              onClick={() => onCreationModeChange("bulk")}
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
                  onChange={(event) =>
                    onRoomNumberChange(event.target.value)
                  }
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
                  onChange={(event) =>
                    onFloorChange(Number(event.target.value))
                  }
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
                  onChange={(event) =>
                    onBulkStartChange(event.target.value)
                  }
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
                  onChange={(event) => onBulkEndChange(event.target.value)}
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
                  onChange={(event) =>
                    onFloorChange(Number(event.target.value))
                  }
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
    </>
  );
}
