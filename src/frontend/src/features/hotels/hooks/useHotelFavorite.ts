import { useCallback, useEffect, useState } from "react";

import {
  addFavorite,
  getMyFavorites,
  isFavorite as checkIsFavorite,
  removeFavorite,
} from "../../../services/hotelFavoriteService";
import { useAuth } from "../../auth/hooks/useAuth";

export function useHotelFavorite(hotelId: string | undefined) {
  const { isCustomer } = useAuth();

  const [isFavorite, setIsFavorite] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadFavoriteStatus = useCallback(async () => {
    if (!isCustomer || !hotelId) {
      setIsFavorite(false);
      return;
    }

    try {
      const result = await checkIsFavorite(hotelId);
      setIsFavorite(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to check favorite status.",
      );
    }
  }, [hotelId, isCustomer]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      void loadFavoriteStatus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [loadFavoriteStatus]);

  async function toggleFavorite() {
    if (!isCustomer || !hotelId || loading) return;

    setLoading(true);
    setError("");

    try {
      if (isFavorite) {
        await removeFavorite(hotelId);
        setIsFavorite(false);
      } else {
        await addFavorite(hotelId);
        setIsFavorite(true);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update favorites.",
      );
    } finally {
      setLoading(false);
    }
  }

  return {
    isFavorite,
    loading,
    error,
    toggleFavorite,
  };
}

export function useHotelFavorites() {
  const { isCustomer } = useAuth();
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isCustomer) {
      return;
    }

    getMyFavorites()
      .then((favorites) =>
        setFavoriteIds(new Set(favorites.map((hotel) => hotel.id))),
      )
      .catch((err) =>
        setError(
          err instanceof Error ? err.message : "Failed to load favorites.",
        ),
      );
  }, [isCustomer]);

  async function toggleFavorite(hotelId: string) {
    if (!isCustomer || loadingId) return;

    setLoadingId(hotelId);
    setError("");

    try {
      if (favoriteIds.has(hotelId)) {
        await removeFavorite(hotelId);
        setFavoriteIds((current) => {
          const updated = new Set(current);
          updated.delete(hotelId);
          return updated;
        });
      } else {
        await addFavorite(hotelId);
        setFavoriteIds((current) => new Set(current).add(hotelId));
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update favorites.",
      );
    } finally {
      setLoadingId(null);
    }
  }

  return {
    favoriteIds,
    loadingId,
    error,
    toggleFavorite,
  };
}
