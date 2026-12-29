import { Heart, MapPin, Share2 } from "lucide-react";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import Breadcrumbs from "../../../shared/components/layout/Breadcrumbs";
import { routes } from "../../../shared/routing/routes";
import type { Hotel } from "../types/hotel";

interface HotelDetailsHeaderProps {
  hotel: Hotel;
  isFavorite: boolean;
  favoriteLoading: boolean;
  favoriteError: string;
  onToggleFavorite: () => void;
}

export default function HotelDetailsHeader({
  hotel,
  isFavorite,
  favoriteLoading,
  favoriteError,
  onToggleFavorite,
}: HotelDetailsHeaderProps) {
  return (
    <>
      <Breadcrumbs items={[
        { label: "Home", to: "/" },
        { label: "Explore Hotels", to: routes.hotels },
        { label: hotel.name },
      ]} />

      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[32px] font-bold leading-10 tracking-[-0.4px] text-foreground">{hotel.name}</h1>
            <span className="text-[13px] tracking-[0.1px] text-brand-primary">★</span>
            <span className="text-[13px] text-muted-foreground">{hotel.starRating} star</span>
            <span className="sr-only">{hotel.averageRating.toFixed(1)}</span>
          </div>
          <p className="mt-1 flex items-center gap-1 text-[13px] font-medium tracking-[0.1px] text-muted-foreground">
            <MapPin size={14} /> {hotel.address}, {hotel.city}, {hotel.country}
          </p>
          <p className="mt-1 text-[12px] text-muted-foreground">{hotel.hotelType}</p>
          <p className="mt-1 text-[13px] text-muted-foreground">
            ({hotel.reviewCount} {hotel.reviewCount === 1 ? "review" : "reviews"})
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-[10px] bg-brand-primary dark:text-brand-primary-foreground px-3 py-2 text-[13px] font-medium text-white">
            {hotel.averageRating.toFixed(1)} / 10
          </span>
          <button
            type="button"
            onClick={onToggleFavorite}
            disabled={favoriteLoading}
            className="flex h-9 items-center gap-2 rounded-[10px] border border-border bg-card px-3 text-[12px] font-semibold text-foreground"
          >
            <Heart size={16} className={isFavorite ? "fill-brand-primary text-brand-primary" : ""} />
            {isFavorite ? "Saved" : "Save"}
          </button>
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(window.location.href)}
            className="flex h-9 items-center gap-2 rounded-[10px] border border-border bg-card px-3 text-[12px] font-semibold text-foreground"
          >
            <Share2 size={16} /> Share
          </button>
        </div>
      </div>
      {favoriteError && <ErrorMessage message={favoriteError} className="mt-3" />}
    </>
  );
}
