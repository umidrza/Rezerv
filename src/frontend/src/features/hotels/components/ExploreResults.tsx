import type { Hotel } from "../types/hotel";
import { getAssetUrl } from "../../../shared/api/client";
import EmptyState from "../../../shared/components/EmptyState";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import HotelCard from "./HotelCard";

interface ExploreResultsProps {
  hotels: Hotel[];
  city: string;
  nights: number;
  sortBy: string;
  loading: boolean;
  error: string;
  page: number;
  totalPages: number;
  totalCount: number;
  exactAssets: string[];
  onSortChange: (value: string) => void;
  onLoadMore: () => void;
}

export default function ExploreResults({
  hotels,
  city,
  nights,
  sortBy,
  loading,
  error,
  page,
  totalPages,
  totalCount,
  exactAssets,
  onSortChange,
  onLoadMore,
}: ExploreResultsProps) {
  return (
    <section className="min-w-0 lg:col-span-9">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-border bg-card px-6 py-3">
        <p className="text-[14px] font-semibold text-foreground">
          Showing {hotels.length || totalCount} properties{city ? ` in ${city}` : ""} · {nights} nights
        </p>
        <label className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
          Sort by:
          <select value={sortBy} onChange={(event) => onSortChange(event.target.value)} className="h-10 rounded-[10px] border border-border bg-background px-3 text-foreground">
            <option value="Name">Recommended</option>
            <option value="AverageRating">Guest rating</option>
            <option value="StarRating">Star rating</option>
          </select>
        </label>
      </div>

      {error && <ErrorMessage message={error} className="mt-4 rounded-lg bg-red-100 dark:bg-red-950 p-4 text-red-700 dark:text-red-200" />}

      {loading ? (
        <div className="mt-4 space-y-4">{[1, 2, 3].map((item) => <div key={item} className="h-[253px] animate-pulse rounded-[16px] bg-muted" />)}</div>
      ) : (
        <div className="mt-4 space-y-4">
          {hotels.slice(0, 4).map((hotel, index) => (
            <HotelCard
              key={hotel.id}
              hotel={hotel}
              image={hotel.primaryImageUrl ? getAssetUrl(hotel.primaryImageUrl) : exactAssets[index % exactAssets.length]}
              variant="horizontal"
              nights={nights}
            />
          ))}
          {hotels.length === 0 && !error && (
            <EmptyState
              title="No stays match those filters"
              message="Try another destination or broaden your search."
              className="rounded-[16px] border border-dashed border-border bg-card px-6 py-14 text-center"
              messageClassName="mt-1 text-sm text-muted-foreground"
            />
          )}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-4 flex justify-center">
          <button type="button" disabled={page === totalPages || loading} onClick={onLoadMore} className="h-10 rounded-[10px] border border-border bg-card px-8 text-[14px] font-semibold text-foreground disabled:opacity-40">
            Load More Hotels
          </button>
        </div>
      )}
    </section>
  );
}
