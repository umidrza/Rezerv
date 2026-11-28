import { useAsyncData } from "../../../hooks/useAsyncData";
import { getErrorMessage } from "../../../utils/getErrorMessage";
import ErrorMessage from "../../../components/ErrorMessage";
import { Link } from "react-router";

import HotelCard from "../components/HotelCard";
import LoadingState from "../../../components/LoadingState";
import {
  getMyFavorites,
  removeFavorite,
} from "../../../services/hotelFavoriteService";
import type { Hotel } from "../../../types/hotel";

export default function MyFavoritesPage() {
  const {
    data: favorites,
    setData: setFavorites,
    loading,
    error,
    setError,
  } = useAsyncData({
    fetchData: getMyFavorites,
    dependencies: [],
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
    <main className="min-h-screen bg-slate-50 px-6 py-12">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">My Favorites</h1>
            <p className="mt-2 text-slate-500">
              Hotels you've saved for later.
            </p>
          </div>

          <Link
            to="/hotels"
            className="rounded-lg bg-orange-500 px-4 py-2 font-semibold text-white hover:bg-orange-600"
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
          <p className="rounded-xl bg-white p-8 text-center text-slate-500 shadow">
            You haven't saved any hotels yet.
          </p>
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
    </main>
  );
}
