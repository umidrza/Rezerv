import type { Hotel } from "../types/hotel";
import { Link } from "react-router";
import { ArrowRight, Heart, MapPin, Star } from "lucide-react";
import { getAssetUrl } from "../../../shared/api/client";
import { hotelDetailsPath } from "../../../shared/routing/routes";
import { formatCurrency } from "../../../shared/lib/formatCurrency";
import { useLowestRoomPrice } from "../hooks/useLowestRoomPrice";

interface HotelCardProps {
  hotel: Hotel;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  favoriteLoading?: boolean;
  variant?: "grid" | "horizontal" | "saved";
  savedLayout?: "grid" | "list";
  image?: string;
  nights?: number;
}

export default function HotelCard({
  hotel,
  isFavorite = false,
  onToggleFavorite,
  favoriteLoading = false,
  variant = "grid",
  savedLayout = "grid",
  image,
  nights = 4,
}: HotelCardProps) {
  const lowestPrice = useLowestRoomPrice(hotel.id, variant !== "grid");

  if (variant === "horizontal") {
    return (
      <article className="grid overflow-hidden rounded-[16px] border border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.05)] md:grid-cols-12">
        <div className="relative h-56 md:col-span-4 md:h-[253px]">
          <img src={image ?? (hotel.primaryImageUrl ? getAssetUrl(hotel.primaryImageUrl) : "/images/explore-solis.png")} alt={hotel.name} className="h-full w-full object-cover" />
        </div>
        <div className="flex min-h-[253px] flex-col gap-3 p-6 md:col-span-8">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[20px] font-semibold tracking-[-0.15px] text-foreground">{hotel.name}</h2>
                <span className="rounded-md bg-brand-subtle px-2 py-1 text-[12px] font-semibold text-brand-accent-text">{hotel.starRating}★</span>
              </div>
              <p className="mt-1 text-[13px] font-medium tracking-[0.1px] text-muted-foreground">{hotel.address || `${hotel.city}, ${hotel.country}`}</p>
            </div>
            {hotel.averageRating > 0 && (
              <div className="flex items-center gap-2">
                <div className="text-right">
                  <p className="text-[13px] font-medium text-foreground">{hotel.averageRating >= 9 ? "Wonderful" : "Good"}</p>
                  <p className="text-[12px] font-semibold tracking-[0.2px] text-muted-foreground">{hotel.reviewCount} reviews</p>
                </div>
                <span className="rounded-md bg-brand-primary dark:text-brand-primary-foreground px-2 py-1 text-[13px] font-medium text-white">{hotel.averageRating.toFixed(1)}</span>
              </div>
            )}
          </div>
          <p className="line-clamp-2 text-[14px] leading-5 text-muted-foreground">{hotel.description}</p>
          <div className="mt-auto flex items-end justify-between border-t border-border pt-3">
            <div>
              {lowestPrice !== null ? (
                <>
                  <p className="text-[18px] font-semibold text-foreground">{formatCurrency(lowestPrice, "USD")} <span className="text-[12px] font-semibold tracking-[0.2px] text-muted-foreground">/ night</span></p>
                  <p className="text-[12px] font-semibold tracking-[0.2px] text-muted-foreground">{formatCurrency(lowestPrice * nights, "USD")} total for {nights} nights</p>
                </>
              ) : (
                <p className="text-[12px] font-semibold tracking-[0.2px] text-muted-foreground">Select dates for availability</p>
              )}
            </div>
            <Link to={hotelDetailsPath(hotel.id)} className="h-9 rounded-[10px] bg-brand-primary dark:text-brand-primary-foreground px-6 py-2 text-[14px] font-semibold text-white">View Details</Link>
          </div>
        </div>
      </article>
    );
  }

  if (variant === "saved") {
    const hotelPath = hotelDetailsPath(hotel.id);

    return (
      <article className={`overflow-hidden rounded-[16px] border border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.05)] ${savedLayout === "list" ? "md:grid md:grid-cols-[300px_minmax(0,1fr)]" : ""}`}>
        <div className={`relative overflow-hidden bg-surface-hover ${savedLayout === "list" ? "aspect-[2.4/1] md:aspect-auto md:min-h-[250px]" : "aspect-[2.4/1]"}`}>
          {hotel.primaryImageUrl ? (
            <img
              src={getAssetUrl(hotel.primaryImageUrl)}
              alt={hotel.name}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No image available
            </div>
          )}
          {onToggleFavorite && (
            <button
              type="button"
              onClick={onToggleFavorite}
              disabled={favoriteLoading}
              aria-label="Remove from favorites"
              className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-card text-brand-primary shadow transition hover:bg-brand-subtle disabled:opacity-50"
            >
              <Heart size={19} className="fill-current" />
            </button>
          )}
        </div>
        <div className="p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="rounded-md bg-brand-subtle px-2 py-1 text-[12px] font-semibold text-brand-accent-text">
              {hotel.starRating}★
            </span>
            {hotel.averageRating > 0 && (
              <span className="rounded-md bg-brand-primary dark:text-brand-primary-foreground px-2 py-1 text-[11px] font-semibold text-white">
                {hotel.averageRating.toFixed(1)} · {hotel.reviewCount} reviews
              </span>
            )}
          </div>
          <h2 className="mt-3 text-[20px] font-semibold tracking-[-0.15px] text-foreground">
            {hotel.name}
          </h2>
          <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <MapPin size={14} className="shrink-0" /> {hotel.address || `${hotel.city}, ${hotel.country}`}
          </p>
          <p className="mt-2 text-[13px] leading-5 text-muted-foreground">{hotel.description}</p>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
            <p className="text-[19px] font-semibold text-foreground">
              {lowestPrice !== null ? formatCurrency(lowestPrice) : "Price unavailable"}
              {lowestPrice !== null && <span className="ml-1 text-[12px] font-normal text-muted-foreground">/ night</span>}
            </p>
            <div className="flex gap-2">
              <Link to={hotelPath} className="inline-flex h-10 items-center rounded-[10px] border border-border px-4 text-[13px] font-semibold text-foreground hover:bg-background">
                View Hotel
              </Link>
              <Link to={hotelPath} className="inline-flex h-10 items-center rounded-[10px] bg-brand-primary dark:text-brand-primary-foreground px-4 text-[13px] font-semibold text-white hover:bg-brand-primary-dark">
                Book Now
              </Link>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group relative overflow-hidden rounded-[16px] border border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/10">
      {onToggleFavorite && (
        <button type="button" onClick={onToggleFavorite} disabled={favoriteLoading}
          aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card/95 text-muted-foreground shadow-sm transition hover:text-rose-600 dark:hover:text-rose-300 disabled:opacity-50">
          <Heart size={19} className={isFavorite ? "fill-rose-500 dark:fill-rose-300 text-rose-500 dark:text-rose-300" : ""} />
        </button>
      )}

      <Link to={hotelDetailsPath(hotel.id)} className="block">
        {hotel.primaryImageUrl ? (
          <img src={getAssetUrl(hotel.primaryImageUrl)} alt={hotel.name} loading="lazy"
            className="h-48 w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
        ) : (
          <div className="flex aspect-[16/10] items-center justify-center bg-muted text-sm text-muted-foreground">No image available</div>
        )}

        <div className="p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1 text-amber-700 dark:text-amber-300" aria-label={`${hotel.starRating} star hotel`}>
              {Array.from({ length: hotel.starRating }, (_, index) => <Star key={index} size={14} className="fill-current" aria-hidden="true" />)}
            </div>
            {hotel.averageRating > 0 && <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-brand-primary dark:text-brand-primary-foreground px-2 py-1 text-xs font-semibold text-white">{hotel.averageRating.toFixed(1)}</span>}
          </div>
          <h3 className="mt-3 line-clamp-1 text-[18px] font-semibold tracking-tight text-foreground">{hotel.name}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted-foreground"><MapPin size={13} className="shrink-0" />{hotel.city}, {hotel.country}</p>
          <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-muted-foreground">{hotel.description}</p>
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md bg-brand-primary dark:text-brand-primary-foreground px-3 text-xs font-semibold text-white">View Details <ArrowRight size={13} aria-hidden="true" /></span>
          </div>
        </div>
      </Link>
    </article>
  );
}
