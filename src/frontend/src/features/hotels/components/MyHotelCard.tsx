import { CalendarDays, Images, Pencil, Star } from "lucide-react";
import { Link } from "react-router";
import type { Hotel } from "../types/hotel";
import { hotelDetailsPath, hotelBookingsPath } from "../../../shared/routing/routes";
import { getAssetUrl } from "../../../shared/api/client";

interface MyHotelCardProps {
  hotel: Hotel;
  onEdit: (hotel: Hotel) => void;
  onToggleStatus: (hotel: Hotel) => void;
  onManageImages: (hotel: Hotel) => void;
}

export default function MyHotelCard({ hotel, onEdit, onToggleStatus, onManageImages }: MyHotelCardProps) {
  return (
    <article className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
      <Link to={hotelDetailsPath(hotel.id)} aria-label={`View ${hotel.name}`} className="group relative block overflow-hidden">
        {hotel.primaryImageUrl ? (
          <img src={getAssetUrl(hotel.primaryImageUrl)} alt={hotel.name} loading="lazy"
            className="aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-[1.03]" />
        ) : (
          <div className="flex aspect-[4/3] items-center justify-center bg-slate-100 text-sm text-slate-500">No image available</div>
        )}
      </Link>

      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold tracking-tight text-slate-950">{hotel.name}</h2>
            <p className="mt-1 text-sm text-slate-500">{hotel.city}, {hotel.country}</p>
          </div>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${hotel.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
            {hotel.isActive ? "Active" : "Inactive"}
          </span>
        </div>

        <div className="mt-3 flex items-center gap-1 text-amber-500" aria-label={`${hotel.starRating} star hotel`}>
          {Array.from({ length: hotel.starRating }, (_, index) => <Star key={index} size={14} className="fill-current" />)}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => onEdit(hotel)}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
            <Pencil size={15} /> Edit
          </button>
          <button type="button" onClick={() => onManageImages(hotel)}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
            <Images size={16} /> Images
          </button>
          <Link to={hotelBookingsPath(hotel.id)}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-orange-700 px-3 text-sm font-semibold text-white transition hover:bg-orange-800">
            <CalendarDays size={16} /> Bookings
          </Link>
          <button type="button" onClick={() => onToggleStatus(hotel)}
            className={`min-h-11 rounded-lg border px-3 text-sm font-semibold transition ${hotel.isActive ? "border-rose-200 text-rose-700 hover:bg-rose-50" : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"}`}>
            {hotel.isActive ? "Deactivate" : "Activate"}
          </button>
        </div>
      </div>
    </article>
  );
}
