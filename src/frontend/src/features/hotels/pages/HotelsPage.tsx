import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Headphones,
  HeartHandshake,
  ShieldCheck,
  Star,
} from "lucide-react";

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
    title: "Rezerv - Find Hotels and Book Your Stay",
    description:
      "Search active hotels by city, country, dates, guests, star rating, and guest rating.",
  });

  const search = useHotelSearch();
  const { isCustomer } = useAuth();
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [favoriteLoadingId, setFavoriteLoadingId] = useState<string | null>(
    null,
  );
  const [favoriteError, setFavoriteError] = useState("");
  const [featuredFilter, setFeaturedFilter] = useState("All");
  const hotelsSectionRef = useRef<HTMLElement>(null);
  const searchControllerRef = useRef<AbortController | null>(null);

  const runSearch = useCallback(
    (pageNumber: number, historyMode: "push" | "replace" = "push") => {
      searchControllerRef.current?.abort();
      const controller = new AbortController();
      searchControllerRef.current = controller;
      void search
        .loadHotels(pageNumber, controller.signal, historyMode)
        .finally(() => {
          if (searchControllerRef.current === controller)
            searchControllerRef.current = null;
        });
    },
    [search.loadHotels],
  );

  useEffect(() => {
    runSearch(1, "replace");
    return () => searchControllerRef.current?.abort();
  }, [runSearch]);

  useEffect(() => {
    if (!isCustomer) return;
    getMyFavorites()
      .then((favorites) =>
        setFavoriteIds(new Set(favorites.map((hotel) => hotel.id))),
      )
      .catch((err) =>
        setFavoriteError(
          err instanceof Error ? err.message : "Failed to load favorites.",
        ),
      );
  }, [isCustomer]);

  async function handleToggleFavorite(hotelId: string) {
    if (favoriteLoadingId) return;
    const currentlyFavorite = favoriteIds.has(hotelId);
    setFavoriteLoadingId(hotelId);
    setFavoriteError("");
    try {
      if (currentlyFavorite) await removeFavorite(hotelId);
      else await addFavorite(hotelId);
      setFavoriteIds((previous) => {
        const updated = new Set(previous);
        if (currentlyFavorite) updated.delete(hotelId);
        else updated.add(hotelId);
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

  const destinations = [
    {
      name: "Amalfi Coast",
      location: "Amalfi Coast",
      image: "/images/amalfi.jpg",
      hotels: "86 hotels",
      average: "$290",
    },
    {
      name: "Kyoto, Japan",
      location: "Kyoto",
      image: "/images/kyoto.jpg",
      hotels: "342 hotels",
      average: "$215",
    },
    {
      name: "Lisbon, Portugal",
      location: "Lisbon",
      image: "/images/lisbon.jpg",
      hotels: "276 hotels",
      average: "$185",
    },
    {
      name: "Zurich, Switzerland",
      location: "Zurich",
      image: "/images/zurich.jpg",
      hotels: "129 hotels",
      average: "$340",
    },
  ];

  return (
    <div className="min-h-screen bg-[#fafafa]">
      <section className="relative h-[980px] overflow-visible bg-[#18181b] text-white sm:h-[620px] lg:h-[520px]">
        <img
          src="/images/hero.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#18181b]/85 via-[#18181b]/55 to-[#18181b]/20" />
        <div className="relative mx-auto max-w-[1280px] px-6 pt-12 sm:pt-24">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[12px] font-semibold text-[#18181b]">
            <span className="h-2 w-2 rounded-full bg-[#c84b09]" />
            4,800+ Verified Hotels &amp; Boutique Resorts
          </div>
          <h1 className="mt-4 max-w-2xl text-4xl font-extrabold tracking-[-0.75px] sm:text-5xl">
            Find Your Perfect Stay
          </h1>
          <p className="mt-3 max-w-xl text-[16px] leading-6 text-white/95">
            Discover exceptional hotels, compare your options, and book your
            next stay
            <br className="hidden sm:block" /> with confidence.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {[
              ["Free cancellation on most stays", ShieldCheck],
              ["Instant booking confirmation", BadgeCheck],
              ["Best price guarantee", HeartHandshake],
            ].map(([label, Icon]) => (
              <span
                key={label as string}
                className="inline-flex items-center gap-1 rounded-full bg-[#18181b]/75 px-3 py-1 text-[13px] font-medium text-white"
              >
                <Icon size={18} aria-hidden="true" /> {label as string}
              </span>
            ))}
          </div>
        </div>
        <div className="absolute bottom-[-68px] left-0 right-0 z-10 mx-auto max-w-[1280px] px-6">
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
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-6 pb-8 pt-28">
        {(search.city ||
          search.country ||
          search.checkIn ||
          search.checkOut ||
          search.guests ||
          search.starRating) && (
          <div
            className="mb-6 flex flex-wrap items-center gap-2"
            aria-label="Applied filters"
          >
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
        )}
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-[32px] font-bold tracking-[-0.4px] text-[#18181b]">
              Popular Destinations
            </h2>
            <p className="mt-1 text-[14px] text-[#52525b]">
              Explore sought-after cities and coastal retreats with verified
              availability.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              search.setCity("");
              search.setCountry("");
              setTimeout(() => runSearch(1), 0);
            }}
            className="hidden items-center gap-1 text-[14px] font-semibold text-[#783200] sm:flex"
          >
            View all destinations <ArrowRight size={18} />
          </button>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {destinations.map((destination) => (
            <button
              key={destination.name}
              type="button"
              onClick={() => {
                search.setCity(destination.location);
                setTimeout(() => runSearch(1), 0);
                hotelsSectionRef.current?.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                });
              }}
              className="group relative h-[288px] overflow-hidden rounded-[16px] border border-[#e4e4e7] bg-[#18181b] text-left"
            >
              <img
                src={destination.image}
                alt=""
                className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#18181b]/85 via-[#18181b]/20 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4">
                <span className="inline-flex rounded-full bg-white/90 px-2 py-1 text-[12px] font-semibold text-[#18181b]">
                  {destination.hotels}
                </span>
                <h3 className="mt-1 text-[18px] font-semibold text-white">
                  {destination.name}
                </h3>
                <p className="text-[12px] font-semibold text-white">
                  Avg. {destination.average} / night
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section
        className="mx-auto max-w-[1280px] px-6 py-8"
        ref={hotelsSectionRef}
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-[32px] font-bold tracking-[-0.4px] text-[#18181b]">
              Featured Hotels
            </h2>
            <p className="mt-1 text-[14px] text-[#52525b]">
              Handpicked properties rated highly by recent Rezerv travelers.
            </p>
          </div>
          <div className="flex flex-wrap gap-1">
            {["All", "Beach & Resort", "City Boutique", "Alpine"].map(
              (filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => handleFeaturedFilter(filter)}
                  className={`rounded-full px-3 py-1 text-[13px] font-medium ${featuredFilter === filter ? "bg-[#fff7ed] text-[#783200]" : "border border-[#e4e4e7] text-[#52525b]"}`}
                >
                  {filter}
                </button>
              ),
            )}
          </div>
        </div>
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {search.loading
            ? "Searching hotels."
            : search.error
              ? "Hotel search failed."
              : `${search.totalCount} ${search.totalCount === 1 ? "hotel" : "hotels"} found.`}
        </p>
        {(search.error || favoriteError) && (
          <ErrorMessage
            message={search.error || favoriteError}
            className="mt-6 rounded-lg bg-red-100 p-4 text-red-700"
          />
        )}
        {search.loading ? (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-[360px] animate-pulse rounded-[16px] bg-slate-200"
              />
            ))}
          </div>
        ) : !search.error && search.hotels.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <p className="font-semibold text-slate-800">
              No stays match those filters
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try another destination or broaden your search.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {search.hotels.slice(0, 4).map((hotel) => (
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
        )}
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

      <section className="mt-8 bg-white">
        <div className="mx-auto max-w-[1280px] px-6 py-10">
          <div className="rounded-[16px] border border-[#e4e4e7] bg-[#fff7ed] px-5 py-4 sm:flex sm:items-center sm:justify-between">
            <div>
              <span className="rounded-full bg-[#c84b09] px-2 py-1 text-[11px] font-semibold text-white">
                Seasonal Offer
              </span>
              <h2 className="mt-2 text-[20px] font-bold text-[#18181b]">
                Save 20% on Early Summer Escapes
              </h2>
              <p className="mt-1 max-w-xl text-[12px] text-[#52525b]">
                Book stays in May for select beach and boutique properties.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                hotelsSectionRef.current?.scrollIntoView({ behavior: "smooth" })
              }
              className="mt-4 rounded-[10px] bg-[#c84b09] px-4 py-2 text-[12px] font-semibold text-white sm:mt-0"
            >
              Claim Offer
            </button>
          </div>
        </div>
      </section>

      <section id="why-rezerv" className="mx-auto max-w-[1280px] px-6 py-10">
        <h2 className="text-[32px] font-bold tracking-[-0.4px] text-[#18181b]">
          Why Choose Rezerv
        </h2>
        <p className="mt-1 text-[14px] text-[#52525b]">
          Built for peace of mind, from search to check-out.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-4">
          {[
            [
              ShieldCheck,
              "Best Price Guarantee",
              "Directly matched rates with no hidden booking fees.",
            ],
            [
              CalendarDays,
              "Secure Booking",
              "Encrypted payments and instant booking confirmation.",
            ],
            [
              BadgeCheck,
              "Verified Reviews",
              "Every guest comes from verified completed stays.",
            ],
            [
              Headphones,
              "24/7 Support",
              "Multilingual help from local hotel and travel specialists.",
            ],
          ].map(([Icon, title, text]) => (
            <div
              key={title as string}
              className="rounded-[16px] border border-[#e4e4e7] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#fff7ed] text-[#783200]">
                <Icon size={18} />
              </div>
              <h3 className="mt-4 text-[14px] font-bold text-[#18181b]">
                {title as string}
              </h3>
              <p className="mt-2 text-[12px] leading-5 text-[#52525b]">
                {text as string}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-6 pb-10">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-[16px] border border-[#e4e4e7] bg-white p-6">
            <h2 className="text-[18px] font-bold text-[#18181b]">
              Trusted by Travelers Worldwide
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {[
                "Finding our Amalfi suite took under five minutes. The room details and cancellation terms were clear throughout.",
                "Checkout was effortless, and support helped us adjust our dates without extra fees.",
              ].map((quote, index) => (
                <div key={quote} className="border-l border-[#e4e4e7] pl-4">
                  <div className="flex gap-0.5 text-amber-400">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star key={star} size={12} className="fill-current" />
                    ))}
                  </div>
                  <p className="mt-2 text-[12px] leading-5 text-[#52525b]">
                    {quote}
                  </p>
                  <p className="mt-3 text-[11px] font-semibold text-[#18181b]">
                    {index === 0 ? "Elena Rossi" : "Marc Dubois"}
                    <span className="block font-normal text-[#71717a]">
                      {index === 0
                        ? "Stayed in Amalfi Coast"
                        : "Stayed in Lisbon"}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-[16px] border border-[#e4e4e7] bg-white p-6">
            <h2 className="text-[18px] font-bold text-[#18181b]">
              Get Member-Only Hotel Deals
            </h2>
            <p className="mt-2 text-[12px] text-[#52525b]">
              Receive curated selections of offers and early access to new
              properties.
            </p>
            <div className="mt-4 flex gap-2">
              <input
                aria-label="Email address"
                type="email"
                placeholder="you@example.com"
                className="h-10 min-w-0 flex-1 rounded-[10px] border border-[#e4e4e7] px-3 text-[13px]"
              />
              <button
                type="button"
                className="h-10 rounded-[10px] bg-[#c84b09] px-4 text-[12px] font-semibold text-white"
              >
                Subscribe
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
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
      className="inline-flex min-h-9 items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 text-sm font-medium text-orange-800"
      aria-label={`Remove ${label} filter`}
    >
      {label}
      <span aria-hidden="true">×</span>
    </button>
  );
}
