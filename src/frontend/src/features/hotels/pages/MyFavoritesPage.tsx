import { useMemo, useState } from "react";
import { Link } from "react-router";
import { Grid2X2, List, Search } from "lucide-react";

import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { getErrorMessage } from "../../../shared/lib/getErrorMessage";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import EmptyState from "../../../shared/components/EmptyState";
import LoadingState from "../../../shared/components/LoadingState";
import { routes } from "../../../shared/routing/routes";
import { getMyFavorites, removeFavorite } from "../api/hotelFavoriteService";
import HotelCard from "../components/HotelCard";
import type { Hotel } from "../types/hotel";

export default function MyFavoritesPage() {
  const {
    data: favorites,
    setData: setFavorites,
    loading,
    error,
    setError,
  } = useAsyncData({
    fetchData: getMyFavorites,
    fallbackError: "Failed to load favorites.",
    initialData: [] as Hotel[],
  });
  const [search, setSearch] = useState("");
  const [starRating, setStarRating] = useState("all");
  const [sortBy, setSortBy] = useState("recent");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [removingId, setRemovingId] = useState<string | null>(null);

  async function handleRemoveFavorite(hotelId: string) {
    setRemovingId(hotelId);
    setError("");
    try {
      await removeFavorite(hotelId);
      setFavorites((previous) =>
        previous.filter((hotel) => hotel.id !== hotelId),
      );
    } catch (err) {
      setError(getErrorMessage(err, "Failed to remove favorite."));
    } finally {
      setRemovingId(null);
    }
  }

  const visibleFavorites = useMemo(() => {
    const filtered = favorites.filter((hotel) => {
      const matchesSearch =
        `${hotel.name} ${hotel.city} ${hotel.country}`
          .toLowerCase()
          .includes(search.trim().toLowerCase());
      const matchesRating =
        starRating === "all" || hotel.starRating === Number(starRating);
      return matchesSearch && matchesRating;
    });

    if (sortBy === "rating") {
      return filtered.slice().sort((a, b) => b.averageRating - a.averageRating);
    }
    if (sortBy === "name") {
      return filtered.slice().sort((a, b) => a.name.localeCompare(b.name));
    }
    return filtered;
  }, [favorites, search, sortBy, starRating]);

  if (loading) return <LoadingState message="Loading your saved hotels..." />;

  return (
    <div className="min-h-screen bg-background px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[1350px]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[24px] font-bold tracking-[-0.35px] text-foreground">
                My Favorites
              </h1>
              <span className="rounded-full bg-brand-subtle px-3 py-1 text-[11px] font-semibold text-brand-accent-text">
                {favorites.length} saved
              </span>
            </div>
            <p className="mt-1 text-[12px] text-muted-foreground">
              Your saved hotels, all in one place.
            </p>
          </div>
          <Link
            to={routes.hotels}
            className="inline-flex h-10 items-center rounded-[10px] bg-brand-primary dark:text-brand-primary-foreground px-4 text-[12px] font-semibold text-white hover:bg-brand-primary-dark"
          >
            Explore Hotels
          </Link>
        </div>

        {error && (
          <ErrorMessage
            message={error}
            className="mt-5 rounded-lg bg-red-100 dark:bg-red-950 p-4 text-red-700 dark:text-red-200"
          />
        )}

        <section className="mt-6 grid gap-3 rounded-[12px] border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_120px_130px_130px_auto]">
          <label className="text-[10px] font-semibold text-muted-foreground">
            Search saved hotels
            <span className="relative mt-1 block">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Hotel name or city..."
                className="field-control h-10 pl-9 text-[11px]"
              />
            </span>
          </label>
          <label className="text-[10px] font-semibold text-muted-foreground">
            Star rating
            <select
              value={starRating}
              onChange={(event) => setStarRating(event.target.value)}
              className="field-control mt-1 h-10 text-[11px]"
            >
              <option value="all">All stars</option>
              {[5, 4, 3, 2, 1].map((rating) => (
                <option key={rating} value={rating}>{rating} stars</option>
              ))}
            </select>
          </label>
          <label className="text-[10px] font-semibold text-muted-foreground">
            Sort by
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              className="field-control mt-1 h-10 text-[11px]"
            >
              <option value="recent">Recently added</option>
              <option value="rating">Highest rated</option>
              <option value="name">Name</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() => { setSearch(""); setStarRating("all"); setSortBy("recent"); }}
            className="mt-auto h-10 rounded-[10px] border border-border px-4 text-[11px] font-semibold text-muted-foreground hover:bg-background"
          >
            Clear Filters
          </button>
          <div className="mt-auto flex h-10 items-center rounded-[10px] border border-border p-1">
            <button
              type="button"
              aria-label="Grid view"
              aria-pressed={viewMode === "grid"}
              onClick={() => setViewMode("grid")}
              className={`flex h-full items-center gap-1 rounded-[7px] px-2 text-[10px] font-semibold ${viewMode === "grid" ? "bg-brand-primary dark:text-brand-primary-foreground text-white" : "text-muted-foreground hover:bg-background"}`}
            >
              <Grid2X2 size={13} /> <span className="hidden xl:inline">Grid</span>
            </button>
            <button
              type="button"
              aria-label="List view"
              aria-pressed={viewMode === "list"}
              onClick={() => setViewMode("list")}
              className={`flex h-full items-center gap-1 rounded-[7px] px-2 text-[10px] font-semibold ${viewMode === "list" ? "bg-brand-primary dark:text-brand-primary-foreground text-white" : "text-muted-foreground hover:bg-background"}`}
            >
              <List size={13} /> <span className="hidden xl:inline">List</span>
            </button>
          </div>
        </section>

        {favorites.length === 0 && !error ? (
          <EmptyState
            title="No saved hotels yet"
            message="Save hotels you like and they will appear here."
            className="mt-5 rounded-[16px] border border-dashed border-border bg-card px-6 py-14 text-center"
          />
        ) : visibleFavorites.length === 0 && !error ? (
          <EmptyState
            title="No matching hotels"
            message="Try a different hotel name, city, or star rating."
            className="mt-5 rounded-[16px] border border-dashed border-border bg-card px-6 py-14 text-center"
          />
        ) : (
          <div className={`mt-5 ${viewMode === "grid" ? "grid grid-cols-1 gap-5 sm:grid-cols-2" : "space-y-5"}`}>
            {visibleFavorites.map((hotel) => (
              <HotelCard
                key={hotel.id}
                hotel={hotel}
                variant="saved"
                savedLayout={viewMode}
                isFavorite
                onToggleFavorite={() => void handleRemoveFavorite(hotel.id)}
                favoriteLoading={removingId === hotel.id}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
