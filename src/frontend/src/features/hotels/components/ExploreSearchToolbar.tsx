import { ChevronDown, Search } from "lucide-react";
import type { FormEvent } from "react";

import DatePicker from "../../../shared/components/DatePicker";

interface ExploreSearchToolbarProps {
  city: string;
  checkIn: string;
  checkOut: string;
  guests: string;
  loading: boolean;
  filtersOpen: boolean;
  onCityChange: (value: string) => void;
  onCheckInChange: (value: string) => void;
  onCheckOutChange: (value: string) => void;
  onGuestsChange: (value: string) => void;
  onFiltersOpenChange: (open: boolean) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export default function ExploreSearchToolbar({
  city,
  checkIn,
  checkOut,
  guests,
  loading,
  filtersOpen,
  onCityChange,
  onCheckInChange,
  onCheckOutChange,
  onGuestsChange,
  onFiltersOpenChange,
  onSubmit,
}: ExploreSearchToolbarProps) {
  return (
    <>
      <form onSubmit={onSubmit} className="mt-4 grid grid-cols-1 gap-3 rounded-[16px] border border-border bg-card p-3 lg:grid-cols-12">
        <label className="lg:col-span-4">
          <span className="mb-1 block text-[12px] font-semibold tracking-[0.2px] text-muted-foreground">Destination</span>
          <input value={city} onChange={(event) => onCityChange(event.target.value)} placeholder="Amalfi Coast, Italy" className="field-control h-10" />
        </label>
        <label className="lg:col-span-2">
          <span className="mb-1 block text-[12px] font-semibold tracking-[0.2px] text-muted-foreground">Check-in</span>
          <DatePicker id="explore-check-in" ariaLabelledBy="explore-check-in-label" value={checkIn} onChange={onCheckInChange} placeholder="05/14/2026" className="h-10" />
        </label>
        <label className="lg:col-span-2">
          <span className="mb-1 block text-[12px] font-semibold tracking-[0.2px] text-muted-foreground">Check-out</span>
          <DatePicker id="explore-check-out" ariaLabelledBy="explore-check-out-label" value={checkOut} onChange={onCheckOutChange} placeholder="05/18/2026" className="h-10" />
        </label>
        <label className="lg:col-span-2">
          <span className="mb-1 block text-[12px] font-semibold tracking-[0.2px] text-muted-foreground">Guests &amp; Rooms</span>
          <select value={guests} onChange={(event) => onGuestsChange(event.target.value)} className="field-control h-10">
            <option value="">Select guests</option>
            <option value="1">1 Guest · 1 Room</option>
            <option value="2">2 Guests · 1 Room</option>
            <option value="3">3 Guests · 1 Room</option>
            <option value="4">4 Guests · 2 Rooms</option>
          </select>
        </label>
        <button type="submit" disabled={loading} className="inline-flex h-10 items-center justify-center gap-2 self-end rounded-[10px] bg-brand-primary dark:text-brand-primary-foreground px-4 text-[14px] font-semibold text-white lg:col-span-2">
          <Search size={17} /> {loading ? "Searching..." : "Update Search"}
        </button>
      </form>

      <button type="button" onClick={() => onFiltersOpenChange(!filtersOpen)} className="mt-4 inline-flex h-10 items-center gap-2 rounded-[10px] border border-border bg-card px-4 text-sm font-semibold lg:hidden">
        Filters <ChevronDown size={16} className={filtersOpen ? "rotate-180" : ""} />
      </button>
    </>
  );
}
