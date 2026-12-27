import { useCallback, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  LockKeyhole,
} from "lucide-react";
import { useParams, useSearchParams } from "react-router";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import EmptyState from "../../../shared/components/EmptyState";
import LoadingState from "../../../shared/components/LoadingState";
import PropertyManagementHeader from "../components/PropertyManagementHeader";
import { blockRoomTypeAvailability, getRoomTypeAvailability, setRoomTypeAvailability } from "../api/roomTypeAvailabilityService";
import { useMyHotels } from "../hooks/useMyHotels";
import { useRoomTypes } from "../hooks/useRoomTypes";
import type { RoomTypeAvailabilityDay } from "../types/roomTypeAvailability";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatAvailabilityDate(date: string): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${date}T12:00:00`));
}

function getAvailabilityStatus(day: RoomTypeAvailabilityDay) {
  if (day.isBlocked) {
    return {
      label: "Blocked",
      className: "bg-[#f4f4f5] text-[#52525b]",
      dotClassName: "bg-[#71717a]",
    };
  }
  if (day.availableInventory === 0) {
    return {
      label: "Full",
      className: "bg-red-50 text-red-700",
      dotClassName: "bg-red-600",
    };
  }
  if (day.availableInventory < day.totalInventory) {
    return {
      label: "Limited",
      className: "bg-[#fff7ed] text-[#9a3412]",
      dotClassName: "bg-[#c84b09]",
    };
  }
  return {
    label: "Available",
    className: "bg-[#f0fdf4] text-[#166534]",
    dotClassName: "bg-[#16a34a]",
  };
}

export default function RoomTypeAvailabilityPage() {
  const { roomTypeId: routeRoomTypeId } = useParams();
  const [searchParams] = useSearchParams();
  const { hotels, loading: hotelsLoading, error: hotelsError } = useMyHotels();
  const [selectedHotelId, setSelectedHotelId] = useState(
    () => searchParams.get("hotelId") ?? "",
  );
  const selectedHotel =
    hotels.find((hotel) => hotel.id === selectedHotelId) ?? hotels[0];
  const activeHotelId = selectedHotel?.id ?? "";
  const {
    roomTypes,
    loading: roomTypesLoading,
    error: roomTypesError,
  } = useRoomTypes(activeHotelId);
  const [selectedRoomTypeId, setSelectedRoomTypeId] = useState(
    () => routeRoomTypeId ?? searchParams.get("roomTypeId") ?? "",
  );
  const activeRoomType =
    roomTypes.find((roomType) => roomType.id === selectedRoomTypeId) ??
    roomTypes[0];
  const activeRoomTypeId = activeRoomType?.id ?? "";
  const [month, setMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(new Date()));
  const [inventoryInputOverride, setInventoryInputOverride] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [mutationError, setMutationError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const fetchAvailability = useCallback(
    (signal: AbortSignal) =>
      getRoomTypeAvailability(
        activeRoomTypeId,
        month.getFullYear(),
        month.getMonth() + 1,
        signal,
      ),
    [activeRoomTypeId, month],
  );
  const availability = useAsyncData({
    fetchData: fetchAvailability,
    fallbackError: "Failed to load room availability.",
    initialData: null,
    enabled: Boolean(activeRoomTypeId),
  });
  const calendar =
    availability.data?.roomTypeId === activeRoomTypeId &&
    availability.data.days[0]?.date.startsWith(
      `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`,
    )
      ? availability.data
      : null;
  const selectedDay = calendar?.days.find((day) => day.date === selectedDate)
    ?? calendar?.days[0]
    ?? null;
  const inventoryInput =
    inventoryInputOverride ??
    (selectedDay ? String(selectedDay.availableInventory) : "");
  const maximumAvailableUnits = selectedDay
    ? Math.max(0, selectedDay.totalInventory - selectedDay.reservedInventory)
    : 0;
  const inventoryValue = Number(inventoryInput);
  const isInventoryInputInvalid =
    inventoryInput.trim() === "" ||
    !Number.isInteger(inventoryValue) ||
    inventoryValue < 0 ||
    inventoryValue > maximumAvailableUnits;
  const isSelectedDatePast =
    selectedDay !== null &&
    selectedDay.date < new Date().toISOString().slice(0, 10);

  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat("en-US", {
        month: "long",
        year: "numeric",
      }).format(month),
    [month],
  );
  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(
      month.getFullYear(),
      month.getMonth(),
      1,
    ).getDay();
    const daysInMonth = new Date(
      month.getFullYear(),
      month.getMonth() + 1,
      0,
    ).getDate();
    const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;

    return Array.from({ length: cellCount }, (_, index) => {
      const dayNumber = index - firstWeekday + 1;
      return dayNumber > 0 && dayNumber <= daysInMonth ? dayNumber : null;
    });
  }, [month]);

  function changeMonth(offset: number) {
    setMonth((current) =>
      new Date(current.getFullYear(), current.getMonth() + offset, 1),
    );
    setSelectedDate("");
    setInventoryInputOverride(null);
    setMutationError("");
    setSuccessMessage("");
  }

  async function saveAvailability() {
    if (!activeRoomTypeId || !selectedDay || inventoryInput.trim() === "")
      return;

    setSaving(true);
    setMutationError("");
    setSuccessMessage("");
    try {
      await setRoomTypeAvailability(
        activeRoomTypeId,
        selectedDay.date,
        Number(inventoryInput),
      );
      await availability.load();
      setInventoryInputOverride(null);
      setSuccessMessage("Availability updated.");
    } catch (error) {
      setMutationError(
        error instanceof Error ? error.message : "Unable to update availability.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function blockRemainingUnits() {
    if (!activeRoomTypeId || !selectedDay)
      return;

    setSaving(true);
    setMutationError("");
    setSuccessMessage("");
    try {
      await blockRoomTypeAvailability(activeRoomTypeId, selectedDay.date);
      await availability.load();
      setInventoryInputOverride(null);
      setSuccessMessage("Remaining units blocked for this date.");
    } catch (error) {
      setMutationError(
        error instanceof Error ? error.message : "Unable to block availability.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (hotelsLoading)
    return <LoadingState message="Loading your hotels..." />;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PropertyManagementHeader
        title="Room Availability"
        description="Review reservations and manage sellable inventory by date."
      />

      {hotelsError && <div className="mb-4"><ErrorMessage message={hotelsError} /></div>}
      {hotels.length > 1 && (
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <label htmlFor="availability-hotel" className="text-xs font-semibold text-[#52525b]">
            Hotel
          </label>
          <select
            id="availability-hotel"
            value={activeHotelId}
            onChange={(event) => {
              setSelectedHotelId(event.target.value);
              setSelectedRoomTypeId("");
              setInventoryInputOverride(null);
            }}
            className="field-control min-w-56 max-w-full"
          >
            {hotels.map((hotel) => (
              <option key={hotel.id} value={hotel.id}>{hotel.name}</option>
            ))}
          </select>
        </div>
      )}

      {!hotels.length ? (
        <EmptyState
          title="No hotels available"
          message="Add or get assigned to a hotel before managing room availability."
          className="rounded-xl border border-[#e4e4e7] bg-white p-10 text-center"
        />
      ) : roomTypesLoading ? (
        <LoadingState message="Loading room types..." />
      ) : roomTypesError ? (
        <ErrorMessage message={roomTypesError} />
      ) : !roomTypes.length ? (
        <EmptyState
          title="No room types available"
          message="Create a room type and add physical rooms to manage availability."
          className="rounded-xl border border-[#e4e4e7] bg-white p-10 text-center"
        />
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#e4e4e7] bg-white p-4">
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="availability-room-type" className="text-xs font-semibold text-[#52525b]">
                Room type
              </label>
              <select
                id="availability-room-type"
                value={activeRoomTypeId}
                onChange={(event) => {
                  setSelectedRoomTypeId(event.target.value);
                  setInventoryInputOverride(null);
                  setMutationError("");
                  setSuccessMessage("");
                }}
                className="field-control min-w-56 max-w-full"
              >
                {roomTypes.map((roomType) => (
                  <option key={roomType.id} value={roomType.id}>{roomType.name}</option>
                ))}
              </select>
            </div>
            <p className="text-xs text-[#71717a]">
              {calendar?.physicalRoomCount ?? activeRoomType?.activeRoomCount ?? 0} active physical units
            </p>
          </div>

          {availability.error && (
            <div className="mb-4"><ErrorMessage message={availability.error} /></div>
          )}
          {mutationError && (
            <div className="mb-4"><ErrorMessage message={mutationError} /></div>
          )}
          {successMessage && (
            <p role="status" className="mb-4 rounded-lg bg-[#f0fdf4] px-4 py-3 text-sm text-[#166534]">
              {successMessage}
            </p>
          )}

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <section
              aria-label={`${monthLabel} room availability calendar`}
              aria-busy={availability.loading}
              className="min-w-0 rounded-xl border border-[#e4e4e7] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-5"
            >
              <div className="mb-5 flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold tracking-tight text-[#18181b]">
                  {monthLabel}
                </h2>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Previous month"
                    onClick={() => changeMonth(-1)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#e4e4e7] text-[#52525b] hover:bg-[#f4f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c84b09]"
                  >
                    <ChevronLeft size={17} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next month"
                    onClick={() => changeMonth(1)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#e4e4e7] text-[#52525b] hover:bg-[#f4f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c84b09]"
                  >
                    <ChevronRight size={17} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 border-b border-[#e4e4e7] pb-2 text-center text-[10px] font-semibold uppercase tracking-wide text-[#71717a] sm:text-xs">
                {weekdays.map((weekday) => (
                  <span key={weekday}>{weekday}</span>
                ))}
              </div>

              {availability.loading && !calendar ? (
                <LoadingState message="Loading availability..." />
              ) : (
                <div className="grid grid-cols-7">
                  {calendarCells.map((dayNumber, index) => {
                    if (dayNumber === null) {
                      return <div key={`empty-${index}`} className="min-h-20 border-b border-r border-[#f4f4f5] sm:min-h-24" aria-hidden="true" />;
                    }

                    const date = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-${String(dayNumber).padStart(2, "0")}`;
                    const day = calendar?.days.find((item) => item.date === date);
                    const status = day ? getAvailabilityStatus(day) : null;
                    const isSelected = selectedDay?.date === date;

                    return (
                      <button
                        key={date}
                        type="button"
                        aria-label={day ? `${date}: ${status?.label}, ${day.availableInventory} available, ${day.reservedInventory} reserved` : date}
                        aria-pressed={isSelected}
                        onClick={() => {
                          setSelectedDate(date);
                          setInventoryInputOverride(null);
                        }}
                        className={`min-h-20 border-b border-r border-[#f4f4f5] p-1.5 text-left transition hover:bg-[#fafafa] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-[#c84b09] sm:min-h-24 sm:p-2 ${
                          isSelected ? "bg-[#fff7ed] ring-1 ring-inset ring-[#c84b09]" : ""
                        }`}
                      >
                        <span className={`text-xs font-semibold ${isSelected ? "text-[#9a3412]" : "text-[#3f3f46]"}`}>
                          {dayNumber}
                        </span>
                        {status && day ? (
                          <span className={`mt-1.5 flex flex-col gap-1 rounded-md px-1.5 py-1 text-[9px] font-semibold leading-tight sm:text-[10px] ${status.className}`}>
                            {status.label !== "Available" && (
                              <span className="flex items-center gap-1">
                                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${status.dotClassName}`} />
                                <span className="truncate">{status.label}</span>
                              </span>
                            )}
                            <span className="truncate">{day.availableInventory} available</span>
                          </span>
                        ) : (
                          <span className="mt-2 block text-[9px] text-[#a1a1aa] sm:text-[10px]">
                            {availability.loading ? "Loading" : "—"}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-[#f4f4f5] pt-4 text-[10px] text-[#52525b] sm:text-xs">
                {[
                  ["bg-[#16a34a]", "Available"],
                  ["bg-[#c84b09]", "Limited"],
                  ["bg-red-600", "Full"],
                  ["bg-[#71717a]", "Blocked"],
                ].map(([color, label]) => (
                  <span key={label} className="inline-flex items-center gap-1.5">
                    <span className={`h-2 w-2 rounded-full ${color}`} aria-hidden="true" />
                    {label}
                  </span>
                ))}
              </div>
            </section>

            <aside className="rounded-xl border border-[#e4e4e7] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
              <div className="mb-4 flex items-center gap-2">
                <CalendarDays size={17} className="text-[#c84b09]" aria-hidden="true" />
                <h2 className="text-base font-semibold text-[#18181b]">
                  {selectedDay ? formatAvailabilityDate(selectedDay.date) : "Select a date"}
                </h2>
              </div>

              {selectedDay ? (
                <>
                  <div className="grid grid-cols-2 gap-3 py-4">
                    <div className="rounded-lg bg-[#fafafa] p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-[#71717a]">Reservations</p>
                      <p className="mt-1 text-lg font-semibold text-[#18181b]">
                        {selectedDay.reservedInventory}
                        <span className="ml-1 text-xs font-normal text-[#71717a]">/ {selectedDay.totalInventory}</span>
                      </p>
                    </div>
                    <div className="rounded-lg bg-[#fafafa] p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-[#71717a]">Sellable now</p>
                      <p className="mt-1 text-lg font-semibold text-[#18181b]">{selectedDay.availableInventory}</p>
                    </div>
                  </div>

                  <label htmlFor="available-inventory" className="block text-xs font-semibold text-[#3f3f46]">
                    Available units
                  </label>
                  <input
                    id="available-inventory"
                    type="number"
                    min={0}
                    max={maximumAvailableUnits}
                    step={1}
                    value={inventoryInput}
                    onChange={(event) => setInventoryInputOverride(event.target.value)}
                    className="field-control mt-2"
                  />
                  <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-4 text-[#71717a]">
                    <CircleHelp size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
                    Existing reservations stay unchanged. This value controls additional bookings.
                  </p>
                  <button
                    type="button"
                    disabled={saving || isSelectedDatePast || isInventoryInputInvalid}
                    onClick={() => void saveAvailability()}
                    className="mt-4 inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-[#c84b09] px-4 py-2 text-xs font-semibold text-white hover:bg-[#a83e06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c84b09] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Update Availability"}
                  </button>
                  <button
                    type="button"
                    disabled={saving || isSelectedDatePast || selectedDay.isBlocked || selectedDay.availableInventory === 0}
                    onClick={() => void blockRemainingUnits()}
                    className="mt-2 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#e4e4e7] px-4 py-2 text-xs font-semibold text-[#3f3f46] hover:bg-[#fafafa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c84b09] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <LockKeyhole size={14} aria-hidden="true" />
                    Block Remaining Units
                  </button>
                  <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-4 text-[#71717a]">
                    <AlertCircle size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
                    Blocking prevents new reservations without changing existing bookings.
                  </p>
                </>
              ) : (
                <p className="text-sm text-[#71717a]">
                  {availability.loading ? "Loading selected date..." : "Select a date to view its inventory."}
                </p>
              )}
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
