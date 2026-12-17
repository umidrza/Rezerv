import { Heart, MapPin, Star } from "lucide-react";
import type { Hotel } from "../../../types/hotel";

interface HotelHeaderProps {
  hotel: Hotel;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  favoriteLoading?: boolean;
}

export default function HotelHeader({ hotel, isFavorite = false, onToggleFavorite, favoriteLoading = false }: HotelHeaderProps) {
  return (
    <section className="mt-5 rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">{hotel.name}</h1>
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
              <Star size={13} className="fill-current" /> {hotel.starRating} star{hotel.starRating === 1 ? "" : "s"}
            </span>
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500"><MapPin size={15} />{hotel.address}, {hotel.city}, {hotel.country}</p>
          <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-800">
            <Star size={15} className="fill-amber-400 text-amber-500" /> {hotel.averageRating.toFixed(1)}
            <span className="font-normal text-slate-500">({hotel.reviewCount} {hotel.reviewCount === 1 ? "review" : "reviews"})</span>
          </p>
        </div>
        {onToggleFavorite && (
          <button type="button" onClick={onToggleFavorite} disabled={favoriteLoading}
            aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50">
            <Heart size={17} className={isFavorite ? "fill-rose-500 text-rose-500" : ""} />
            {isFavorite ? "Saved" : "Save"}
          </button>
        )}
      </div>
      <p className="mt-5 max-w-4xl text-sm leading-7 text-slate-600 sm:text-base">{hotel.description}</p>
    </section>
  );
}
