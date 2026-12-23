import type { Hotel } from "../../../types/hotel";
import { Link } from "react-router";
import { ArrowRight, Heart, MapPin, Star } from "lucide-react";
import { getAssetUrl } from "../../../services/api";

interface HotelCardProps {
  hotel: Hotel;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  favoriteLoading?: boolean;
}

export default function HotelCard({
  hotel,
  isFavorite = false,
  onToggleFavorite,
  favoriteLoading = false,
}: HotelCardProps) {
  return (
    <article className="group relative overflow-hidden rounded-xl border border-slate-200/80 bg-white transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/10">
      {onToggleFavorite && (
        <button type="button" onClick={onToggleFavorite} disabled={favoriteLoading}
          aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
          className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-slate-600 shadow-sm transition hover:text-rose-600 disabled:opacity-50">
          <Heart size={19} className={isFavorite ? "fill-rose-500 text-rose-500" : ""} />
        </button>
      )}

      <Link to={`/hotels/${hotel.id}`} className="block">
        {hotel.primaryImageUrl ? (
          <img src={getAssetUrl(hotel.primaryImageUrl)} alt={hotel.name} loading="lazy"
            className="aspect-[16/10] w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
        ) : (
          <div className="flex aspect-[16/10] items-center justify-center bg-slate-100 text-sm text-slate-500">No image available</div>
        )}

        <div className="p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="line-clamp-1 text-lg font-semibold tracking-tight text-slate-950">{hotel.name}</h3>
            {hotel.averageRating > 0 && <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800"><Star size={13} className="fill-current" />{hotel.averageRating.toFixed(1)}</span>}
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500"><MapPin size={14} className="shrink-0" />{hotel.city}, {hotel.country}</p>
          <p className="mt-3 flex items-center gap-1 text-amber-500" aria-label={`${hotel.starRating} star hotel`}>
            {Array.from({ length: hotel.starRating }, (_, index) => <Star key={index} size={14} className="fill-current" aria-hidden="true" />)}
          </p>
          <p className="mt-1 text-xs text-slate-500">{hotel.averageRating > 0 ? `${hotel.reviewCount} guest ${hotel.reviewCount === 1 ? "review" : "reviews"}` : "No guest reviews yet"}</p>
          <p className="mt-3 line-clamp-2 min-h-10 text-sm leading-5 text-slate-600">{hotel.description}</p>
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <span className="text-xs text-slate-500">Select dates for availability</span>
            <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-orange-700">View property <ArrowRight size={15} aria-hidden="true" /></span>
          </div>
        </div>
      </Link>
    </article>
  );
}
