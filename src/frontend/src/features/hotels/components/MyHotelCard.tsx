import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronDown, Images, Pencil, Star } from "lucide-react";
import { Link } from "react-router";
import type { Hotel } from "../types/hotel";
import type { ManagerDashboardPropertyMetric } from "../../dashboard/types/dashboard";
import { hotelDetailsPath, hotelBookingsPath } from "../../../shared/routing/routes";
import { getAssetUrl } from "../../../shared/api/client";
import { formatCurrency } from "../../../shared/lib/formatCurrency";

interface MyHotelCardProps {
  hotel: Hotel;
  showPortfolioMetrics?: boolean;
  metrics?: ManagerDashboardPropertyMetric;
  metricsLoading?: boolean;
  onEdit: (hotel: Hotel) => void;
  onToggleStatus: (hotel: Hotel) => void;
  onManageImages: (hotel: Hotel) => void;
}

export default function MyHotelCard({
  hotel,
  showPortfolioMetrics = false,
  metrics,
  metricsLoading = false,
  onEdit,
  onToggleStatus,
  onManageImages,
}: MyHotelCardProps) {
  const [actionsOpen, setActionsOpen] = useState(false);
  const actionsRef = useRef<HTMLDivElement>(null);
  const actionButtonRef = useRef<HTMLButtonElement>(null);
  const occupancyRate = hotel.isActive && metrics && metrics.activeRooms > 0
    ? (metrics.occupiedRooms / metrics.activeRooms) * 100
    : null;

  useEffect(() => {
    if (!actionsOpen) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !actionsRef.current?.contains(event.target)) {
        setActionsOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActionsOpen(false);
        actionButtonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [actionsOpen]);

  function runAction(action: () => void) {
    setActionsOpen(false);
    action();
  }

  return (
    <article className="overflow-hidden rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      <div className="grid md:grid-cols-[minmax(160px,0.36fr)_minmax(0,1fr)]">
        <Link
          to={hotelDetailsPath(hotel.id)}
          aria-label={`View ${hotel.name}`}
          className="group relative block min-h-40 overflow-hidden bg-surface-hover focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-ring"
        >
          {hotel.primaryImageUrl ? (
            <img
              src={getAssetUrl(hotel.primaryImageUrl)}
              alt={hotel.name}
              loading="lazy"
              className="h-full min-h-40 w-full object-cover transition duration-300 group-hover:scale-[1.03] md:absolute md:inset-0"
            />
          ) : (
            <div className="flex h-full min-h-40 items-center justify-center text-sm text-muted-foreground">
              No image available
            </div>
          )}
        </Link>

        <div className="min-w-0 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold tracking-tight text-foreground">
                  {hotel.name}
                </h2>
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                    hotel.isActive
                      ? "bg-green-50 dark:bg-green-950 text-green-800 dark:text-green-200"
                      : "bg-surface-hover text-muted-foreground"
                  }`}
                >
                  {hotel.isActive ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-1 text-brand-accent-text" aria-label={`${hotel.starRating} star hotel`}>
                {Array.from({ length: hotel.starRating }, (_, index) => (
                  <Star key={index} size={12} className="fill-current" aria-hidden="true" />
                ))}
                <span className="sr-only">{hotel.starRating} star hotel</span>
              </div>
            </div>

            <div ref={actionsRef} className="relative shrink-0">
              <button
                ref={actionButtonRef}
                type="button"
                aria-label={`Actions for ${hotel.name}`}
                aria-expanded={actionsOpen}
                aria-controls={`hotel-actions-${hotel.id}`}
                onClick={() => setActionsOpen((open) => !open)}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Actions
                <ChevronDown size={14} aria-hidden="true" />
              </button>
              {actionsOpen && (
                <div
                  id={`hotel-actions-${hotel.id}`}
                  className="absolute right-0 top-full z-20 mt-1 min-w-40 rounded-lg border border-border bg-card p-1 shadow-lg"
                >
                  <button
                    type="button"
                    onClick={() => runAction(() => onEdit(hotel))}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-background focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <Pencil size={14} aria-hidden="true" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => runAction(() => onManageImages(hotel))}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-foreground hover:bg-background focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <Images size={14} aria-hidden="true" /> Images
                  </button>
                  <Link
                    to={hotelBookingsPath(hotel.id)}
                    onClick={() => setActionsOpen(false)}
                    className="flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-foreground hover:bg-background focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <CalendarDays size={14} aria-hidden="true" /> Bookings
                  </Link>
                  <button
                    type="button"
                    onClick={() => runAction(() => onToggleStatus(hotel))}
                    className={`flex w-full items-center rounded-md px-3 py-2 text-left text-xs font-medium hover:bg-background focus-visible:outline-2 focus-visible:outline-ring ${
                      hotel.isActive ? "text-red-700 dark:text-red-200" : "text-green-800 dark:text-green-200"
                    }`}
                  >
                    {hotel.isActive ? "Deactivate" : "Activate"}
                  </button>
                </div>
              )}
            </div>
          </div>

          <p className="mt-1 text-[11px] text-muted-foreground">
            {hotel.city} — {hotel.address}
          </p>
          <p className="mt-2 line-clamp-2 text-xs leading-5 text-muted-foreground">
            {hotel.description || "No description provided."}
          </p>
          {showPortfolioMetrics ? (
            <>
              <p className="mt-2 text-[10px] text-muted-foreground">
                {hotel.city} · {metricsLoading ? "Loading room inventory…" : `${metrics?.totalRoomTypes ?? "—"} room types · ${metrics?.totalRooms ?? "—"} physical rooms`}
              </p>

              <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-border pt-3 sm:grid-cols-4">
                <Metric label="Total bookings" value={metricsLoading ? "Loading…" : metrics?.totalBookings.toLocaleString() ?? "—"} />
                <Metric label="Occupancy rate" value={metricsLoading ? "Loading…" : occupancyRate === null ? "—" : `${occupancyRate.toFixed(0)}%`} />
                <Metric label="Avg. rating" value={hotel.reviewCount > 0 ? `${hotel.averageRating.toFixed(1)} ★` : "—"} detail={hotel.reviewCount > 0 ? `${hotel.reviewCount} reviews` : "No reviews"} />
                <Metric label="Monthly revenue" value={metricsLoading ? "Loading…" : metrics ? formatCurrency(metrics.monthlyRevenue) : "—"} />
              </dl>
            </>
          ) : (
            <p className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">
              {hotel.reviewCount > 0
                ? `${hotel.averageRating.toFixed(1)} average rating · ${hotel.reviewCount} reviews`
                : "No guest reviews yet."}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

function Metric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[9px] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 truncate text-xs font-semibold text-foreground">{value}</dd>
      {detail && <dd className="text-[9px] text-muted-foreground">{detail}</dd>}
    </div>
  );
}
