import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { Link } from "react-router";

import DatePicker from "../../../components/DatePicker";
import ErrorMessage from "../../../components/ErrorMessage";
import { getAssetUrl } from "../../../services/api";
import { getRoomTypesByHotel } from "../../../services/hotelService";
import { usePageMetadata } from "../../../hooks/usePageMetadata";
import { useHotelSearch } from "../hooks/useHotelSearch";

export default function ExploreHotelsPage() {
  usePageMetadata({
    title: "Explore Hotels - Rezerv",
    description: "Explore hotels and compare availability, rates, amenities, and guest ratings.",
  });

  const search = useHotelSearch();
  const [freeCancellation, setFreeCancellation] = useState(true);
  const [breakfast, setBreakfast] = useState(false);
  const [wonderful, setWonderful] = useState(true);
  const [veryGood, setVeryGood] = useState(false);
  const [fiveStar, setFiveStar] = useState(true);
  const [fourStar, setFourStar] = useState(true);
  const [hotelResort, setHotelResort] = useState(true);
  const [boutiqueVilla, setBoutiqueVilla] = useState(false);
  const [swimmingPool, setSwimmingPool] = useState(true);
  const [spa, setSpa] = useState(false);
  const [airportShuttle, setAirportShuttle] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const searchControllerRef = useRef<AbortController | null>(null);

  const runSearch = useCallback((pageNumber: number, historyMode: "push" | "replace" = "push") => {
    searchControllerRef.current?.abort();
    const controller = new AbortController();
    searchControllerRef.current = controller;
    void search.loadHotels(pageNumber, controller.signal, historyMode).finally(() => {
      if (searchControllerRef.current === controller) searchControllerRef.current = null;
    });
  }, [search.loadHotels]);

  useEffect(() => {
    runSearch(1, "replace");
    return () => searchControllerRef.current?.abort();
  }, [runSearch]);

  function resetFilters() {
    setFreeCancellation(false);
    setBreakfast(false);
    setWonderful(false);
    setVeryGood(false);
    setFiveStar(false);
    setFourStar(false);
    setHotelResort(false);
    setBoutiqueVilla(false);
    setSwimmingPool(false);
    setSpa(false);
    setAirportShuttle(false);
    search.setMinimumAverageRating("");
    search.setStarRating("");
  }

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    runSearch(1);
  }

  const exactAssets = [
    "/images/explore-solis.png",
    "/images/explore-veranda.png",
    "/images/explore-casa.png",
  ];

  const nights = search.checkIn && search.checkOut ? 4 : 4;

  return (
    <div className="min-h-screen bg-[#fafafa]">
      <main className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[12px] font-semibold tracking-[0.2px]">
          <Link to="/" className="text-[#71717a]">Home</Link>
          <span className="text-[#71717a]">/</span>
          <span className="text-[#18181b]">Explore Hotels</span>
        </nav>
        <h1 className="mt-1 text-[32px] font-bold tracking-[-0.4px] text-[#18181b]">Explore Hotels</h1>

        <form onSubmit={handleSearch} className="mt-4 grid grid-cols-1 gap-3 rounded-[16px] border border-[#e4e4e7] bg-white p-3 lg:grid-cols-12">
          <label className="lg:col-span-4">
            <span className="mb-1 block text-[12px] font-semibold tracking-[0.2px] text-[#52525b]">Destination</span>
            <input value={search.city} onChange={(event) => search.setCity(event.target.value)} placeholder="Amalfi Coast, Italy" className="field-control h-10" />
          </label>
          <label className="lg:col-span-2">
            <span className="mb-1 block text-[12px] font-semibold tracking-[0.2px] text-[#52525b]">Check-in</span>
            <DatePicker id="explore-check-in" ariaLabelledBy="explore-check-in-label" value={search.checkIn} onChange={search.setCheckIn} placeholder="05/14/2026" />
          </label>
          <label className="lg:col-span-2">
            <span className="mb-1 block text-[12px] font-semibold tracking-[0.2px] text-[#52525b]">Check-out</span>
            <DatePicker id="explore-check-out" ariaLabelledBy="explore-check-out-label" value={search.checkOut} onChange={search.setCheckOut} placeholder="05/18/2026" />
          </label>
          <label className="lg:col-span-2">
            <span className="mb-1 block text-[12px] font-semibold tracking-[0.2px] text-[#52525b]">Guests &amp; Rooms</span>
            <select value={search.guests} onChange={(event) => search.setGuests(event.target.value)} className="field-control h-10">
              <option value="">Select guests</option>
              <option value="1">1 Guest · 1 Room</option>
              <option value="2">2 Guests · 1 Room</option>
              <option value="3">3 Guests · 1 Room</option>
              <option value="4">4 Guests · 2 Rooms</option>
            </select>
          </label>
          <button type="submit" disabled={search.loading} className="inline-flex h-10 items-center justify-center gap-2 self-end rounded-[10px] bg-[#c84b09] px-4 text-[14px] font-semibold text-white lg:col-span-2">
            <Search size={17} /> {search.loading ? "Searching..." : "Update Search"}
          </button>
        </form>

        <button type="button" onClick={() => setFiltersOpen((open) => !open)} className="mt-4 inline-flex h-10 items-center gap-2 rounded-[10px] border border-[#e4e4e7] bg-white px-4 text-sm font-semibold lg:hidden">
          Filters <ChevronDown size={16} className={filtersOpen ? "rotate-180" : ""} />
        </button>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside className={`${filtersOpen ? "block" : "hidden"} rounded-[16px] border border-[#e4e4e7] bg-white p-6 lg:col-span-3 lg:block`}>
            <div className="flex items-center justify-between border-b border-[#f4f4f5] pb-3">
              <h2 className="text-[20px] font-semibold tracking-[-0.15px] text-[#18181b]">Filters</h2>
              <button type="button" onClick={resetFilters} className="text-[12px] font-semibold tracking-[0.2px] text-[#783200]">Reset all</button>
            </div>
            <FilterRange />
            <FilterChecks title="Booking Policies" items={[
              ["free-cancellation", "Free cancellation", freeCancellation, setFreeCancellation],
              ["breakfast", "Breakfast included", breakfast, setBreakfast],
            ]} />
            <FilterChecks title="Star Rating" items={[
              ["five-star", "5 Stars", fiveStar, (value: boolean) => { setFiveStar(value); search.setStarRating(value ? "5" : ""); }],
              ["four-star", "4 Stars", fourStar, (value: boolean) => { setFourStar(value); search.setStarRating(value ? "4" : ""); }],
            ]} />
            <FilterChecks title="Guest Rating" items={[
              ["wonderful", "Wonderful: 9+", wonderful, (value: boolean) => { setWonderful(value); search.setMinimumAverageRating(value ? "4.5" : ""); }],
              ["very-good", "Very Good: 8+", veryGood, setVeryGood],
            ]} />
            <FilterChecks title="Property Type" items={[
              ["hotel-resort", "Hotels & Resorts", hotelResort, setHotelResort],
              ["boutique-villa", "Boutique Villas", boutiqueVilla, setBoutiqueVilla],
            ]} />
            <FilterChecks title="Facilities" items={[
              ["swimming-pool", "Swimming pool", swimmingPool, setSwimmingPool],
              ["spa-wellness", "Spa & wellness", spa, setSpa],
              ["airport-shuttle", "Airport shuttle", airportShuttle, setAirportShuttle],
            ]} />
          </aside>

          <section className="min-w-0 lg:col-span-9">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#e4e4e7] bg-white px-6 py-3">
              <p className="text-[14px] font-semibold text-[#18181b]">
                Showing {search.hotels.length || search.totalCount} properties{search.city ? ` in ${search.city}` : ""} · {nights} nights
              </p>
              <label className="flex items-center gap-2 text-[13px] font-medium text-[#52525b]">
                Sort by:
                <select value={search.sortBy} onChange={(event) => search.setSortBy(event.target.value)} className="h-8 rounded-[10px] border border-[#e4e4e7] bg-[#fafafa] px-3 text-[#18181b]">
                  <option value="Name">Recommended</option>
                  <option value="AverageRating">Guest rating</option>
                  <option value="StarRating">Star rating</option>
                </select>
              </label>
            </div>

            {search.error && <ErrorMessage message={search.error} className="mt-4 rounded-lg bg-red-100 p-4 text-red-700" />}

            {search.loading ? (
              <div className="mt-4 space-y-4">{[1, 2, 3].map((item) => <div key={item} className="h-[253px] animate-pulse rounded-[16px] bg-slate-200" />)}</div>
            ) : (
              <div className="mt-4 space-y-4">
                {search.hotels.slice(0, 4).map((hotel, index) => (
                  <ExploreHotelCard
                    key={hotel.id}
                    hotel={hotel}
                    image={hotel.primaryImageUrl ? getAssetUrl(hotel.primaryImageUrl) : exactAssets[index % exactAssets.length]}
                  />
                ))}
                {search.hotels.length === 0 && !search.error && (
                  <div className="rounded-[16px] border border-dashed border-[#e4e4e7] bg-white px-6 py-14 text-center">
                    <p className="font-semibold text-[#18181b]">No stays match those filters</p>
                    <p className="mt-1 text-sm text-[#71717a]">Try another destination or broaden your search.</p>
                  </div>
                )}
              </div>
            )}

            {search.totalPages > 1 && (
              <div className="mt-4 flex justify-center">
                <button type="button" disabled={search.page === search.totalPages || search.loading} onClick={() => runSearch(search.page + 1)} className="h-10 rounded-[10px] border border-[#e4e4e7] bg-white px-8 text-[14px] font-semibold text-[#18181b] disabled:opacity-40">
                  Load More Hotels
                </button>
              </div>
            )}
          </section>
        </div>
      </main>

    </div>
  );
}

type FilterItem = [string, string, boolean, (value: boolean) => void];

function FilterChecks({ title, items }: { title: string; items: FilterItem[] }) {
  return (
    <div className="border-t border-[#f4f4f5] pt-3">
      <h3 className="mb-2 text-[13px] font-medium text-[#18181b]">{title}</h3>
      <div className="space-y-2">
        {items.map(([id, label, checked, onChange]) => (
          <label key={id} className="flex h-5 items-center gap-2 text-[14px] text-[#52525b]">
            <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="sr-only" />
            <span className={`flex size-4 items-center justify-center rounded-[4px] border ${checked ? "border-[#c84b09] bg-[#c84b09] text-white" : "border-[#e4e4e7] bg-white"}`}>
              {checked && <Check size={12} />}
            </span>
            {label}
          </label>
        ))}
      </div>
    </div>
  );
}

function FilterRange() {
  return (
    <div className="py-3">
      <div className="flex items-center justify-between text-[13px]"><span className="font-medium text-[#18181b]">Max price / night</span><span className="font-medium text-[#783200]">$450</span></div>
      <input type="range" min="50" max="450" defaultValue="450" aria-label="Maximum price per night" className="mt-3 w-full accent-[#c84b09]" />
    </div>
  );
}

function ExploreHotelCard({ hotel, image }: {
  hotel: { id: string; name: string; description: string; address: string; city: string; country: string; starRating: number; averageRating: number; reviewCount: number };
  image: string;
}) {
  const [lowestPrice, setLowestPrice] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    getRoomTypesByHotel(hotel.id)
      .then((roomTypes) => {
        if (!active) return;
        const prices = roomTypes
          .map((roomType) => roomType.pricePerNight)
          .filter((price) => Number.isFinite(price));
        setLowestPrice(prices.length > 0 ? Math.min(...prices) : null);
      })
      .catch(() => {
        if (active) setLowestPrice(null);
      });
    return () => {
      active = false;
    };
  }, [hotel.id]);

  return (
    <article className="grid overflow-hidden rounded-[16px] border border-[#e4e4e7] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] md:grid-cols-12">
      <div className="relative h-56 md:col-span-4 md:h-[253px]">
        <img src={image} alt={hotel.name} className="h-full w-full object-cover" />
      </div>
      <div className="flex min-h-[253px] flex-col gap-3 p-6 md:col-span-8">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2"><h2 className="text-[20px] font-semibold tracking-[-0.15px] text-[#18181b]">{hotel.name}</h2><span className="rounded-md bg-[#fff7ed] px-2 py-1 text-[12px] font-semibold text-[#783200]">{hotel.starRating}★</span></div>
            <p className="mt-1 text-[13px] font-medium tracking-[0.1px] text-[#71717a]">{hotel.address || `${hotel.city}, ${hotel.country}`}</p>
          </div>
          {hotel.averageRating > 0 && (
            <div className="flex items-center gap-2">
              <div className="text-right"><p className="text-[13px] font-medium text-[#18181b]">{hotel.averageRating >= 9 ? "Wonderful" : "Good"}</p><p className="text-[12px] font-semibold tracking-[0.2px] text-[#71717a]">{hotel.reviewCount} reviews</p></div>
              <span className="rounded-md bg-[#c84b09] px-2 py-1 text-[13px] font-medium text-white">{hotel.averageRating.toFixed(1)}</span>
            </div>
          )}
        </div>
        <p className="line-clamp-2 text-[14px] leading-5 text-[#52525b]">{hotel.description}</p>
        <div className="mt-auto flex items-end justify-between border-t border-[#f4f4f5] pt-3">
          <div>
            {lowestPrice !== null ? (
              <>
                <p className="text-[18px] font-semibold text-[#18181b]">${lowestPrice.toFixed(0)} <span className="text-[12px] font-semibold tracking-[0.2px] text-[#71717a]">/ night</span></p>
                <p className="text-[12px] font-semibold tracking-[0.2px] text-[#52525b]">${(lowestPrice * 4).toFixed(0)} total for 4 nights</p>
              </>
            ) : (
              <p className="text-[12px] font-semibold tracking-[0.2px] text-[#71717a]">Select dates for availability</p>
            )}
          </div>
          <Link to={`/hotels/${hotel.id}`} className="h-9 rounded-[10px] bg-[#c84b09] px-6 py-2 text-[14px] font-semibold text-white">View Details</Link>
        </div>
      </div>
    </article>
  );
}
