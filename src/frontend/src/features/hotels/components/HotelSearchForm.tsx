import { useState } from "react";
import DatePicker from "../../../shared/components/DatePicker";
import FormField from "../../../shared/components/FormField";
import FormInput from "../../../shared/components/FormInput";
import { parseISO } from "date-fns";
import {
  MapPin,
  Search,
} from "lucide-react";

interface HotelSearchFormProps {
  city: string;
  setCity: (value: string) => void;
  country: string;
  setCountry: (value: string) => void;
  checkIn: string;
  setCheckIn: (value: string) => void;
  checkOut: string;
  setCheckOut: (value: string) => void;
  guests: string;
  setGuests: (value: string) => void;
  starRating: string;
  setStarRating: (value: string) => void;
  minimumAverageRating: string;
  setMinimumAverageRating: (value: string) => void;
  sortBy: string;
  setSortBy: (value: string) => void;
  loading: boolean;
  onSearch: (event: React.FormEvent<HTMLFormElement>) => void;
}

export default function HotelSearchForm({
  city,
  setCity,
  checkIn,
  setCheckIn,
  checkOut,
  setCheckOut,
  guests,
  setGuests,
  setStarRating,
  setMinimumAverageRating,
  loading,
  onSearch,
}: HotelSearchFormProps) {
  const [stayType, setStayType] = useState("All Stays");

  function handleCheckInChange(value: string) {
    setCheckIn(value);

    if (checkOut && value && checkOut <= value) {
      setCheckOut("");
    }
  }

  const inputClassName = "field-control";

  return (
    <form
      onSubmit={onSearch}
      className="w-full min-w-0 rounded-[16px] border border-border bg-card p-4 sm:p-[24px]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
        <div
          className="flex flex-wrap gap-1"
          role="tablist"
          aria-label="Stay category"
        >
          {[
            "All Stays",
            "Luxury Resorts",
            "Boutique Hotels",
            "Beachfront",
            "City Breaks",
          ].map((type) => (
            <button
              key={type}
              type="button"
              role="tab"
              aria-selected={stayType === type}
              onClick={() => {
                setStayType(type);
                if (type === "All Stays") {
                  setStarRating("");
                  setMinimumAverageRating("");
                } else if (type === "Luxury Resorts") {
                  setStarRating("5");
                } else if (type === "Boutique Hotels") {
                  setMinimumAverageRating("4");
                } else if (type === "Beachfront") {
                  setStarRating("4");
                } else {
                  setMinimumAverageRating("4");
                }
              }}
              className={`rounded-full px-3 py-1 text-[13px] font-medium ${stayType === type ? "bg-brand-subtle text-brand-accent-text" : "border border-border text-muted-foreground"}`}
            >
              {type}
            </button>
          ))}
        </div>
        <span className="text-[12px] font-semibold tracking-[0.2px] text-muted-foreground">
          No hidden booking fees
        </span>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-12">
        <FormField
          className="relative min-w-0 xl:col-span-4"
          htmlFor="hotel-search-city"
          label={
            <span className="text-[12px] font-semibold tracking-[0.2px] text-muted-foreground">
              Destination or Hotel
            </span>
          }
        >
          <FormInput
            id="hotel-search-city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Amalfi Coast, Italy"
            className={`${inputClassName} border-border bg-background pl-10`}
          />
          <MapPin
            size={18}
            className="pointer-events-none absolute bottom-[15px] left-3 text-muted-foreground"
            aria-hidden="true"
          />
        </FormField>

        <FormField
          className="min-w-0 xl:col-span-2"
          label={
            <span className="text-[12px] font-semibold tracking-[0.2px] text-muted-foreground">
              Check-in
            </span>
          }
          htmlFor="hotel-search-check-in"
        >
          <DatePicker
            id="hotel-search-check-in"
            ariaLabelledBy="hotel-search-check-in-label"
            value={checkIn}
            onChange={handleCheckInChange}
            placeholder="Select date"
          />
        </FormField>

        <FormField
          className="min-w-0 xl:col-span-2"
          label={
            <span className="text-[12px] font-semibold tracking-[0.2px] text-muted-foreground">
              Check-out
            </span>
          }
          htmlFor="hotel-search-check-out"
        >
          <DatePicker
            id="hotel-search-check-out"
            ariaLabelledBy="hotel-search-check-out-label"
            value={checkOut}
            onChange={setCheckOut}
            placeholder="Select date"
            minDate={checkIn ? parseISO(checkIn) : undefined}
          />
        </FormField>

        <FormField
          className="min-w-0 xl:col-span-2"
          htmlFor="hotel-search-guests"
          label={
            <span className="text-[12px] font-semibold tracking-[0.2px] text-muted-foreground">
              Guests &amp; Rooms
            </span>
          }
        >
          <FormInput
            id="hotel-search-guests"
            type="number"
            min="1"
            value={guests}
            onChange={(e) => setGuests(e.target.value)}
            placeholder="2 Guests · 1 Room"
            className={`${inputClassName} border-border bg-background`}
          />
        </FormField>

        <div className="flex items-end xl:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-brand-primary dark:text-brand-primary-foreground px-4 text-[14px] font-semibold text-white transition hover:bg-brand-primary-dark disabled:cursor-wait disabled:opacity-60"
          >
            <Search size={17} /> {loading ? "Searching..." : "Search Hotels"}
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1">
        <span className="mr-1 text-[12px] font-semibold tracking-[0.2px] text-muted-foreground">
          Trending:
        </span>
        {[
          "Amalfi Coast",
          "Kyoto, Japan",
          "Paris, France",
          "Zermatt, Switzerland",
        ].map((destination) => (
          <button
            key={destination}
            type="button"
            onClick={() => setCity(destination)}
            className="rounded-full border border-border bg-background px-2 py-1 text-[12px] font-semibold tracking-[0.2px] text-muted-foreground"
          >
            {destination}
          </button>
        ))}
      </div>
    </form>
  );
}
