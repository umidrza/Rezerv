import { useCallback, useEffect, useRef, useState } from "react";

import HotelCard from "../components/HotelCard";
import HotelSearchForm from "../components/HotelSearchForm";
import { useHotelSearch } from "../hooks/useHotelSearch";
import { useAuth } from "../../auth/hooks/useAuth";
import {
  getMyFavorites,
  addFavorite,
  removeFavorite,
} from "../../../services/hotelFavoriteService";
import ErrorMessage from "../../../components/ErrorMessage";
import { usePageMetadata } from "../../../hooks/usePageMetadata";

export default function HotelsPage() {
  usePageMetadata({
    title: "Rezerv — Find Hotels and Book Your Stay",
    description: "Search active hotels by city, country, dates, guests, star rating, and guest rating. Save favorites and request reservations.",
  });

  const search = useHotelSearch();
  const { loadHotels } = search;
  const { isCustomer } = useAuth();

  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [favoriteLoadingId, setFavoriteLoadingId] = useState<string | null>(
    null,
  );
  const [favoriteError, setFavoriteError] = useState("");

  const hotelsSectionRef = useRef<HTMLElement>(null);
  const searchControllerRef = useRef<AbortController | null>(null);

  const runSearch = useCallback((
    pageNumber: number,
    historyMode: "push" | "replace" = "push",
  ) => {
    searchControllerRef.current?.abort();

    const controller = new AbortController();
    searchControllerRef.current = controller;

    void loadHotels(pageNumber, controller.signal, historyMode).finally(() => {
      if (searchControllerRef.current === controller) {
        searchControllerRef.current = null;
      }
    });
  }, [loadHotels]);

  useEffect(() => {
    searchControllerRef.current?.abort();
  }, [
    search.city,
    search.country,
    search.checkIn,
    search.checkOut,
    search.guests,
    search.starRating,
    search.minimumAverageRating,
    search.sortBy,
  ]);

  useEffect(() => {
    runSearch(1, "replace");
    return () => searchControllerRef.current?.abort();
  }, [runSearch]);

  useEffect(() => {
    if (!isCustomer) {
      return;
    }

    getMyFavorites()
      .then((favorites) => {
        setFavoriteIds(new Set(favorites.map((hotel) => hotel.id)));
      })
      .catch((err) => {
        setFavoriteError(
          err instanceof Error ? err.message : "Failed to load favorites.",
        );
      });
  }, [isCustomer]);

  async function handleToggleFavorite(hotelId: string) {
    if (favoriteLoadingId) return;

    const currentlyFavorite = favoriteIds.has(hotelId);

    setFavoriteLoadingId(hotelId);
    setFavoriteError("");

    try {
      if (currentlyFavorite) {
        await removeFavorite(hotelId);
      } else {
        await addFavorite(hotelId);
      }

      setFavoriteIds((previous) => {
        const updated = new Set(previous);

        if (currentlyFavorite) {
          updated.delete(hotelId);
        } else {
          updated.add(hotelId);
        }

        return updated;
      });
    } catch (err) {
      setFavoriteError(
        err instanceof Error ? err.message : "Failed to update favorites.",
      );
    } finally {
      setFavoriteLoadingId(null);
    }
  }

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    runSearch(1);

    setTimeout(() => {
      hotelsSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 100);
  }

  return (
    <main className="min-h-screen bg-[#f7f6f3]">
      <section className="relative overflow-hidden bg-slate-950 px-4 pb-8 pt-14 text-white sm:px-6 sm:pb-10 sm:pt-16">
        <div className="relative mx-auto max-w-7xl">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-orange-300">Stay somewhere memorable</p>
          <h1 className="w-full min-w-0 max-w-2xl break-words whitespace-normal text-balance text-3xl font-semibold tracking-tight sm:text-5xl">Find a stay that feels like yours.</h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">Thoughtful places, trusted guest reviews, and an easier way to plan your next trip.</p>
          <div aria-hidden="true" className="absolute -right-20 -top-28 hidden h-80 w-80 rounded-full border border-white/10 md:block" />
          <div aria-hidden="true" className="absolute -right-8 -top-16 hidden h-56 w-56 rounded-full border border-orange-400/25 md:block" />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <HotelSearchForm
          city={search.city}
          setCity={search.setCity}
          country={search.country}
          setCountry={search.setCountry}
          checkIn={search.checkIn}
          setCheckIn={search.setCheckIn}
          checkOut={search.checkOut}
          setCheckOut={search.setCheckOut}
          guests={search.guests}
          setGuests={search.setGuests}
          starRating={search.starRating}
          setStarRating={search.setStarRating}
          minimumAverageRating={search.minimumAverageRating}
          setMinimumAverageRating={search.setMinimumAverageRating}
          sortBy={search.sortBy}
          setSortBy={search.setSortBy}
          loading={search.loading}
          onSearch={handleSearch}
        />
        {(search.city || search.country || search.checkIn || search.checkOut || search.guests || search.starRating || search.minimumAverageRating || search.sortBy !== "Name") && (
          <div className="mt-4 flex flex-wrap items-center gap-2" aria-label="Applied filters">
            <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Applied</span>
            {search.city && <FilterChip label={`City: ${search.city}`} onRemove={() => search.setCity("")} />}
            {search.country && <FilterChip label={`Country: ${search.country}`} onRemove={() => search.setCountry("")} />}
            {search.checkIn && <FilterChip label={`From: ${search.checkIn}`} onRemove={() => search.setCheckIn("")} />}
            {search.checkOut && <FilterChip label={`To: ${search.checkOut}`} onRemove={() => search.setCheckOut("")} />}
            {search.guests && <FilterChip label={`${search.guests} guests`} onRemove={() => search.setGuests("")} />}
            {search.starRating && <FilterChip label={`${search.starRating} star hotel`} onRemove={() => search.setStarRating("")} />}
            {search.minimumAverageRating && <FilterChip label={`${search.minimumAverageRating}+ guest rating`} onRemove={() => search.setMinimumAverageRating("")} />}
            {search.sortBy !== "Name" && <FilterChip label={`Sort: ${search.sortBy}`} onRemove={() => search.setSortBy("Name")} />}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8" ref={hotelsSectionRef}>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-orange-700">Explore</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">Stays for your next trip</h2>
          </div>
          {!search.loading && <p className="text-sm text-slate-500">{search.totalCount} {search.totalCount === 1 ? "property" : "properties"}</p>}
        </div>

        <p
          className="sr-only"
          aria-live="polite"
          aria-atomic="true"
        >
          {search.loading
            ? "Searching hotels."
            : search.error
              ? "Hotel search failed."
              : `${search.totalCount} ${search.totalCount === 1 ? "hotel" : "hotels"} found.${
                  search.totalPages > 0
                    ? ` Page ${search.page} of ${search.totalPages}.`
                    : ""
                }`}
        </p>

        {(search.error || favoriteError) && (
          <ErrorMessage
            message={search.error || favoriteError}
            className="mb-6 rounded-lg bg-red-100 p-4 text-red-700"
          />
        )}

        {!search.loading && search.hotels.length === 0 && !search.error && (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <p className="font-semibold text-slate-800">No stays match those filters</p>
            <p className="mt-1 text-sm text-slate-500">Try another destination or broaden your search.</p>
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {search.hotels.map((hotel) => (
            <HotelCard
              key={hotel.id}
              hotel={hotel}
              isFavorite={isCustomer && favoriteIds.has(hotel.id)}
              onToggleFavorite={
                isCustomer ? () => handleToggleFavorite(hotel.id) : undefined
              }
              favoriteLoading={favoriteLoadingId === hotel.id}
            />
          ))}
        </div>

        {search.totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-4">
            <button
              disabled={search.page === 1 || search.loading}
              onClick={() => runSearch(search.page - 1)}
              className="rounded-lg border px-4 py-2 disabled:opacity-40"
            >
              Previous
            </button>

            <span
              className="text-slate-600"
              aria-live="polite"
              aria-atomic="true"
            >
              Page {search.page} of {search.totalPages}
            </span>

            <button
              disabled={search.page === search.totalPages || search.loading}
              onClick={() => runSearch(search.page + 1)}
              className="rounded-lg border px-4 py-2 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

function FilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onRemove}
      className="inline-flex min-h-9 items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 text-sm font-medium text-orange-800 hover:bg-orange-100"
      aria-label={`Remove ${label} filter`}
    >
      {label}
      <span aria-hidden="true">×</span>
    </button>
  );
}
