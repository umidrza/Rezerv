import { usePageMetadata } from "../../../shared/hooks/usePageMetadata";
import { useHotelSearch } from "../hooks/useHotelSearch";
import Breadcrumbs from "../../../shared/components/layout/Breadcrumbs";
import ExploreSearchToolbar from "../components/ExploreSearchToolbar";
import ExploreFiltersSidebar from "../components/ExploreFiltersSidebar";
import ExploreResults from "../components/ExploreResults";
import { useExploreFilters } from "../hooks/useExploreFilters";
import { EXPLORE_FALLBACK_IMAGES } from "../constants/exploreAssets";
import { useHotelSearchController } from "../hooks/useHotelSearchController";

export default function ExploreHotelsPage() {
  usePageMetadata({
    title: "Explore Hotels - Rezerv",
    description: "Explore hotels and compare availability, rates, amenities, and guest ratings.",
  });

  const search = useHotelSearch();
  const { loadHotels } = search;
  const {
    freeCancellation,
    breakfast,
    wonderful,
    veryGood,
    fiveStar,
    fourStar,
    hotelResort,
    boutiqueVilla,
    swimmingPool,
    spa,
    airportShuttle,
    filtersOpen,
    setFiltersOpen,
    resetFilters,
    handleFilterChange,
  } = useExploreFilters({
    starRating: search.starRating,
    minimumAverageRating: search.minimumAverageRating,
    setMinimumAverageRating: search.setMinimumAverageRating,
    setStarRating: search.setStarRating,
  });
  const { runSearch } = useHotelSearchController(loadHotels);

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    runSearch(1);
  }

  const nights = search.checkIn && search.checkOut ? 4 : 4;

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6">
        <Breadcrumbs items={[
          { label: "Home", to: "/" },
          { label: "Explore Hotels" },
        ]} />
        <h1 className="mt-1 text-[32px] font-bold tracking-[-0.4px] text-foreground">Explore Hotels</h1>

        <ExploreSearchToolbar
          city={search.city}
          checkIn={search.checkIn}
          checkOut={search.checkOut}
          guests={search.guests}
          loading={search.loading}
          filtersOpen={filtersOpen}
          onCityChange={search.setCity}
          onCheckInChange={search.setCheckIn}
          onCheckOutChange={search.setCheckOut}
          onGuestsChange={search.setGuests}
          onFiltersOpenChange={setFiltersOpen}
          onSubmit={handleSearch}
        />

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <ExploreFiltersSidebar
            open={filtersOpen}
            freeCancellation={freeCancellation}
            breakfast={breakfast}
            wonderful={wonderful}
            veryGood={veryGood}
            fiveStar={fiveStar}
            fourStar={fourStar}
            hotelResort={hotelResort}
            boutiqueVilla={boutiqueVilla}
            swimmingPool={swimmingPool}
            spa={spa}
            airportShuttle={airportShuttle}
            onReset={resetFilters}
            onItemChange={handleFilterChange}
          />

          <ExploreResults
            hotels={search.hotels}
            city={search.city}
            nights={nights}
            sortBy={search.sortBy}
            loading={search.loading}
            error={search.error}
            page={search.page}
            totalPages={search.totalPages}
            totalCount={search.totalCount}
            exactAssets={[...EXPLORE_FALLBACK_IMAGES]}
            onSortChange={search.setSortBy}
            onLoadMore={() => runSearch(search.page + 1)}
          />
        </div>
      </div>

    </div>
  );
}


