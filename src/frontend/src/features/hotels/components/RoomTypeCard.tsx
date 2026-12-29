import { BedDouble, CalendarDays, DoorOpen, Pencil, Tags } from "lucide-react";
import { Link } from "react-router";
import { getAssetUrl } from "../../../shared/api/client";
import {
  editRoomTypePath,
  roomManagementPath,
  roomTypeAvailabilityPath,
} from "../../../shared/routing/routes";
import { formatCurrency } from "../../../shared/lib/formatCurrency";
import type { RoomType } from "../types/roomType";

interface RoomTypeCardProps {
  roomType: RoomType;
  fallbackImageUrl: string | null;
}

export default function RoomTypeCard({
  roomType,
  fallbackImageUrl,
}: RoomTypeCardProps) {
  const physicalRoomCount = roomType.physicalRoomCount ?? 0;
  const activeRoomCount = roomType.activeRoomCount ?? 0;
  const imageUrl = roomType.imageUrl || fallbackImageUrl;

  return (
    <article className="grid min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:grid-cols-[minmax(150px,0.42fr)_minmax(0,1fr)]">
      <div className="relative min-h-52 bg-surface-hover sm:min-h-64">
        {imageUrl ? (
          <img
            src={getAssetUrl(imageUrl)}
            alt={`${roomType.name} room`}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div
            className="flex h-full min-h-52 items-center justify-center text-muted-foreground sm:min-h-64"
            aria-hidden="true"
          >
            <BedDouble size={42} strokeWidth={1.4} />
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            {roomType.name}
          </h2>
          <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
              activeRoomCount > 0
                ? "bg-green-50 dark:bg-green-950 text-green-800 dark:text-green-200"
                : "bg-surface-hover text-muted-foreground"
            }`}
          >
            {activeRoomCount > 0 ? "Active" : "Inactive"}
          </span>
        </div>

        <p className="mt-1 line-clamp-2 min-h-10 text-xs leading-5 text-muted-foreground">
          {roomType.description || "No description provided."}
        </p>

        <p className="mt-2 text-xs font-medium text-muted-foreground">
          Max {roomType.capacity} {roomType.capacity === 1 ? "guest" : "guests"}
          <span aria-hidden="true"> · </span>
          {physicalRoomCount}{" "}
          {physicalRoomCount === 1 ? "physical room" : "physical rooms"}
        </p>
        {(roomType.roomSizeSquareMeters || roomType.beds?.length) && (
          <p className="mt-1 text-[11px] text-muted-foreground">
            {roomType.roomSizeSquareMeters
              ? `${roomType.roomSizeSquareMeters} m²`
              : ""}
            {roomType.roomSizeSquareMeters && roomType.beds?.length ? " · " : ""}
            {roomType.beds?.map((bed) => `${bed.quantity} × ${bed.bedType}`).join(", ")}
          </p>
        )}
        <p className="mt-1 text-[11px] font-semibold text-brand-accent-text">
          {activeRoomCount} available{" "}
          {activeRoomCount === 1 ? "unit" : "units"}
        </p>

        <div className="mt-auto border-t border-border pt-3">
          <p className="text-base font-semibold text-foreground">
            {formatCurrency(roomType.pricePerNight)}
            <span className="ml-1 text-xs font-normal text-muted-foreground">
              /night
            </span>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              to={editRoomTypePath(roomType.id)}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[11px] font-semibold text-foreground hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Pencil size={12} aria-hidden="true" />
              Edit
            </Link>
            <Link
              to={roomTypeAvailabilityPath(roomType.id, roomType.hotelId)}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[11px] font-semibold text-foreground hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <CalendarDays size={12} aria-hidden="true" />
              Availability
            </Link>
            <Link
              to={roomManagementPath(roomType.id)}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[11px] font-semibold text-foreground hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <DoorOpen size={12} aria-hidden="true" />
              Rooms
            </Link>
            <Link
              to={editRoomTypePath(roomType.id, "price")}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-subtle px-3 py-1.5 text-[11px] font-semibold text-brand-accent-text hover:bg-brand-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Tags size={12} aria-hidden="true" />
              Pricing
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
