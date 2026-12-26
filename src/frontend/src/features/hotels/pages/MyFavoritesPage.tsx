import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { getErrorMessage } from "../../../shared/lib/getErrorMessage";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import { Link } from "react-router";

import HotelCard from "../components/HotelCard";
import EmptyState from "../../../shared/components/EmptyState";
import { routes } from "../../../shared/routing/routes";
import LoadingState from "../../../shared/components/LoadingState";
import {
  getMyFavorites,
  removeFavorite,
} from "../api/hotelFavoriteService";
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

  async function handleRemoveFavorite(hotelId: string) {
    try {
      await removeFavorite(hotelId);
      setFavorites((previous) =>
        previous.filter((hotel) => hotel.id !== hotelId),
      );
    } catch (err) {
      setError(getErrorMessage(err, "Failed to remove favorite."));
    }
  }

  if (loading) return <LoadingState />;

  return (
    <div className="min-h-screen bg-[#fafafa] px-6 py-12">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-[32px] font-bold tracking-[-0.4px] text-[#18181b]">My Favorites</h1>
            <p className="mt-2 text-slate-500">
              Hotels you've saved for later.
            </p>
          </div>

          <Link
            to={routes.hotels}
            className="rounded-[10px] bg-[#c84b09] px-4 py-2 font-semibold text-white hover:bg-[#9f3b07]"
          >
            Explore hotels
          </Link>
        </div>

        {error && (
          <ErrorMessage
            message={error}
            className="mb-6 rounded-lg bg-red-100 p-4 text-red-700"
          />
        )}

        {favorites.length === 0 && !error && (
          <EmptyState message="You haven't saved any hotels yet." />
        )}

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {favorites.map((hotel) => (
            <HotelCard
              key={hotel.id}
              hotel={hotel}
              isFavorite
              onToggleFavorite={() => handleRemoveFavorite(hotel.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
