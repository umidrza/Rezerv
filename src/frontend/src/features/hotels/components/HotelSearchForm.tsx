import { useState } from "react";
import DatePicker from "../../../components/DatePicker";
import FormField from "../../../components/FormField";
import FormInput from "../../../components/FormInput";
import { parseISO } from "date-fns";
import { ChevronDown, Globe2, MapPin, Search, SlidersHorizontal, Star, Users } from "lucide-react";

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
  country,
  setCountry,
  checkIn,
  setCheckIn,
  checkOut,
  setCheckOut,
  guests,
  setGuests,
  starRating,
  setStarRating,
  minimumAverageRating,
  setMinimumAverageRating,
  sortBy,
  setSortBy,
  loading,
  onSearch,
}: HotelSearchFormProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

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
      className="w-full min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-900/10 sm:p-6"
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(220px,2fr)_repeat(2,minmax(150px,1fr))_minmax(120px,.8fr)_auto]">
      <FormField className="min-w-0" htmlFor="hotel-search-city" label={<span className="inline-flex items-center gap-1.5"><MapPin size={14} className="text-slate-500" />Destination city</span>}>
        <FormInput
          id="hotel-search-city"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Where are you going?"
          className={inputClassName}
        />
      </FormField>

      <FormField className="min-w-0" label="Check-in" htmlFor="hotel-search-check-in">
        <DatePicker
          id="hotel-search-check-in"
          ariaLabelledBy="hotel-search-check-in-label"
          value={checkIn}
          onChange={handleCheckInChange}
          placeholder="Select date"
        />
      </FormField>

      <FormField className="min-w-0" label="Check-out" htmlFor="hotel-search-check-out">
        <DatePicker
          id="hotel-search-check-out"
          ariaLabelledBy="hotel-search-check-out-label"
          value={checkOut}
          onChange={setCheckOut}
          placeholder="Select date"
          minDate={checkIn ? parseISO(checkIn) : undefined}
        />
      </FormField>

      <FormField className="min-w-0" htmlFor="hotel-search-guests" label={<span className="inline-flex items-center gap-1.5"><Users size={14} className="text-slate-500" />Guests</span>}>
        <FormInput
          id="hotel-search-guests"
          type="number"
          min="1"
          value={guests}
          onChange={(e) => setGuests(e.target.value)}
          placeholder="Number of guests"
          className={inputClassName}
        />
      </FormField>

      <div className="flex items-end">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-orange-700 px-4 font-semibold text-white transition hover:bg-orange-800 disabled:cursor-wait disabled:opacity-60"
        >
          <Search size={17} /> {loading ? "Searching..." : "Search stays"}
        </button>
      </div>
      </div>

      <div className="mt-4 border-t border-slate-100 pt-4">
        <button
          type="button"
          aria-expanded={showAdvanced}
          aria-controls="hotel-search-advanced-filters"
          onClick={() => setShowAdvanced((visible) => !visible)}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-700"
        >
          <SlidersHorizontal size={16} />
          Advanced filters
          <ChevronDown size={16} className={`transition ${showAdvanced ? "rotate-180" : ""}`} />
        </button>

        {showAdvanced && (
          <div id="hotel-search-advanced-filters" className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <FormField htmlFor="hotel-search-country" label={<span className="inline-flex items-center gap-1.5"><Globe2 size={14} />Country</span>}>
              <FormInput id="hotel-search-country" value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Any country" className={inputClassName} />
            </FormField>
            <FormField htmlFor="hotel-search-rating" label={<span className="inline-flex items-center gap-1.5"><Star size={14} />Hotel rating</span>}>
              <select id="hotel-search-rating" value={starRating} onChange={(e) => setStarRating(e.target.value)} className={inputClassName}>
                <option value="">Any rating</option>
                {[3, 4, 5].map((rating) => <option key={rating} value={rating}>{rating} stars</option>)}
              </select>
            </FormField>
            <FormField htmlFor="hotel-search-guest-rating" label="Minimum guest rating">
              <select id="hotel-search-guest-rating" value={minimumAverageRating} onChange={(e) => setMinimumAverageRating(e.target.value)} className={inputClassName}>
                <option value="">Any guest rating</option>
                {[3, 4, 4.5].map((rating) => <option key={rating} value={rating}>{rating}+ stars</option>)}
              </select>
            </FormField>
            <FormField htmlFor="hotel-search-sort" label={<span className="inline-flex items-center gap-1.5"><SlidersHorizontal size={14} />Sort by</span>}>
              <select id="hotel-search-sort" value={sortBy} onChange={(e) => setSortBy(e.target.value)} className={inputClassName}>
                <option value="Name">Name</option>
                <option value="StarRating">Hotel stars</option>
                <option value="AverageRating">Guest rating</option>
              </select>
            </FormField>
          </div>
        )}
      </div>
    </form>
  );
}
