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
    <article className="group relative overflow-hidden rounded-[16px] border border-[#e4e4e7] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/10">
      {onToggleFavorite && (
        <button type="button" onClick={onToggleFavorite} disabled={favoriteLoading}
          aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-[#e4e4e7] bg-white/95 text-slate-600 shadow-sm transition hover:text-rose-600 disabled:opacity-50">
          <Heart size={19} className={isFavorite ? "fill-rose-500 text-rose-500" : ""} />
        </button>
      )}

      <Link to={`/hotels/${hotel.id}`} className="block">
        {hotel.primaryImageUrl ? (
          <img src={getAssetUrl(hotel.primaryImageUrl)} alt={hotel.name} loading="lazy"
            className="h-48 w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
        ) : (
          <div className="flex aspect-[16/10] items-center justify-center bg-slate-100 text-sm text-slate-500">No image available</div>
        )}

        <div className="p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1 text-amber-400" aria-label={`${hotel.starRating} star hotel`}>
              {Array.from({ length: hotel.starRating }, (_, index) => <Star key={index} size={14} className="fill-current" aria-hidden="true" />)}
            </div>
            {hotel.averageRating > 0 && <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#c84b09] px-2 py-1 text-xs font-semibold text-white">{hotel.averageRating.toFixed(1)}</span>}
          </div>
          <h3 className="mt-3 line-clamp-1 text-[18px] font-semibold tracking-tight text-[#18181b]">{hotel.name}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-[#71717a]"><MapPin size={13} className="shrink-0" />{hotel.city}, {hotel.country}</p>
          <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-[#52525b]">{hotel.description}</p>
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md bg-[#c84b09] px-3 text-xs font-semibold text-white">View Details <ArrowRight size={13} aria-hidden="true" /></span>
          </div>
        </div>
      </Link>
    </article>
  );
}
