import { useRef, useState } from "react";

import {
  HotelCard,
  HotelSearchForm,
  useHotelFavorites,
  useHotelSearch,
} from "../../features/hotels";
import { useAuth } from "../../features/auth";
import ErrorMessage from "../../components/ErrorMessage";
import { usePageMetadata } from "../../hooks/usePageMetadata";
import FilterChip from "../../components/ui/FilterChip";
import EmptyState from "../../components/EmptyState";
import HomeHero from "./components/HomeHero";
import DestinationSection from "./components/DestinationSection";
import FeaturedHotelSection from "./components/FeaturedHotelSection";
import SeasonalOffer from "./components/SeasonalOffer";
import BenefitsSection from "./components/BenefitsSection";
import { popularDestinations } from "./homeContent";
import { useHotelSearchController } from "../../features/hotels/hooks/useHotelSearchController";

export default function HomePage() {
  usePageMetadata({
    title: "Rezerv - Find Hotels and Book Your Stay",
    description:
      "Search active hotels by city, country, dates, guests, star rating, and guest rating.",
  });

  const search = useHotelSearch();
  const { loadHotels } = search;
  const { isCustomer } = useAuth();
  const {
    favoriteIds,
    loadingId: favoriteLoadingId,
    error: favoriteError,
    toggleFavorite: handleToggleFavorite,
  } = useHotelFavorites();
  const [featuredFilter, setFeaturedFilter] = useState("All");
  const hotelsSectionRef = useRef<HTMLElement>(null);
  const { runSearch } = useHotelSearchController(loadHotels);


  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    runSearch(1);
    setTimeout(
      () =>
        hotelsSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        }),
      100,
    );
  }

  function handleFeaturedFilter(filter: string) {
    setFeaturedFilter(filter);
    search.setStarRating(
      filter === "All" ? "" : filter === "Alpine" ? "5" : "4",
    );
    setTimeout(() => runSearch(1), 0);
  }

  return (
    <div className="min-h-screen bg-[#fafafa]">
      <HomeHero
        searchForm={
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
        }
      />

      {(search.city ||
        search.country ||
        search.checkIn ||
        search.checkOut ||
        search.guests ||
        search.starRating) && (
        <div className="mx-auto max-w-[1280px] px-6">
          <div className="mb-6 flex flex-wrap items-center gap-2" aria-label="Applied filters">
            {search.city && (
              <FilterChip
                label={`City: ${search.city}`}
                onRemove={() => search.setCity("")}
              />
            )}
            {search.country && (
              <FilterChip
                label={`Country: ${search.country}`}
                onRemove={() => search.setCountry("")}
              />
            )}
            {search.checkIn && (
              <FilterChip
                label={`From: ${search.checkIn}`}
                onRemove={() => search.setCheckIn("")}
              />
            )}
            {search.checkOut && (
              <FilterChip
                label={`To: ${search.checkOut}`}
                onRemove={() => search.setCheckOut("")}
              />
            )}
            {search.guests && (
              <FilterChip
                label={`${search.guests} guests`}
                onRemove={() => search.setGuests("")}
              />
            )}
          </div>
        </div>
      )}
      <DestinationSection
        destinations={popularDestinations}
        onViewAll={() => {
          search.setCity("");
          search.setCountry("");
          setTimeout(() => runSearch(1), 0);
        }}
        onSelect={(destination) => {
          search.setCity(destination.location);
          setTimeout(() => runSearch(1), 0);
          hotelsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
      />

      <FeaturedHotelSection
        sectionRef={hotelsSectionRef}
        featuredFilter={featuredFilter}
        filters={["All", "Beach & Resort", "City Boutique", "Alpine"]}
        onFilterChange={handleFeaturedFilter}
      >
          <p className="sr-only" aria-live="polite" aria-atomic="true">
            {search.loading
              ? "Searching hotels."
              : search.error
                ? "Hotel search failed."
                : `${search.totalCount} ${search.totalCount === 1 ? "hotel" : "hotels"} found.`}
          </p>
          {(search.error || favoriteError) && (
            <ErrorMessage message={search.error || favoriteError} className="mt-6 rounded-lg bg-red-100 p-4 text-red-700" />
          )}
          {search.loading ? (
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((item) => (
                <div key={item} className="h-[360px] animate-pulse rounded-[16px] bg-slate-200" />
              ))}
            </div>
          ) : !search.error && search.hotels.length === 0 ? (
            <EmptyState title="No stays match those filters" message="Try another destination or broaden your search." className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center" />
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {search.hotels.slice(0, 4).map((hotel) => (
                <HotelCard
                  key={hotel.id}
                  hotel={hotel}
                  isFavorite={isCustomer && favoriteIds.has(hotel.id)}
                  onToggleFavorite={isCustomer ? () => handleToggleFavorite(hotel.id) : undefined}
                  favoriteLoading={favoriteLoadingId === hotel.id}
                />
              ))}
            </div>
          )}
          {search.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-4">
              <button disabled={search.page === 1 || search.loading} onClick={() => runSearch(search.page - 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">Previous</button>
              <span className="text-slate-600" aria-live="polite" aria-atomic="true">Page {search.page} of {search.totalPages}</span>
              <button disabled={search.page === search.totalPages || search.loading} onClick={() => runSearch(search.page + 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">Next</button>
            </div>
          )}
      </FeaturedHotelSection>

      <SeasonalOffer
        onClaim={() =>
          hotelsSectionRef.current?.scrollIntoView({ behavior: "smooth" })
        }
      />
      <BenefitsSection />
    </div>
  );
}

