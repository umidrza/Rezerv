import { Check } from "lucide-react";

type FilterItem = [string, string, boolean, (value: boolean) => void];

export type ExploreFilterKey =
  | "freeCancellation"
  | "breakfast"
  | "wonderful"
  | "veryGood"
  | "fiveStar"
  | "fourStar"
  | "hotelResort"
  | "boutiqueVilla"
  | "swimmingPool"
  | "spa"
  | "airportShuttle";

interface ExploreFiltersSidebarProps {
  open: boolean;
  freeCancellation: boolean;
  breakfast: boolean;
  wonderful: boolean;
  veryGood: boolean;
  fiveStar: boolean;
  fourStar: boolean;
  hotelResort: boolean;
  boutiqueVilla: boolean;
  swimmingPool: boolean;
  spa: boolean;
  airportShuttle: boolean;
  onReset: () => void;
  onItemChange: (key: ExploreFilterKey, value: boolean) => void;
}

export default function ExploreFiltersSidebar({
  open,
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
  onReset,
  onItemChange,
}: ExploreFiltersSidebarProps) {
  return (
    <aside className={`${open ? "block" : "hidden"} rounded-[16px] border border-[#e4e4e7] bg-white p-6 lg:col-span-3 lg:block`}>
      <div className="flex items-center justify-between border-b border-[#f4f4f5] pb-3">
        <h2 className="text-[20px] font-semibold tracking-[-0.15px] text-[#18181b]">Filters</h2>
        <button type="button" onClick={onReset} className="text-[12px] font-semibold tracking-[0.2px] text-[#783200]">Reset all</button>
      </div>
      <FilterRange />
      <FilterChecks title="Booking Policies" items={[
        ["free-cancellation", "Free cancellation", freeCancellation, (value) => onItemChange("freeCancellation", value)],
        ["breakfast", "Breakfast included", breakfast, (value) => onItemChange("breakfast", value)],
      ]} />
      <FilterChecks title="Star Rating" items={[
        ["five-star", "5 Stars", fiveStar, (value) => onItemChange("fiveStar", value)],
        ["four-star", "4 Stars", fourStar, (value) => onItemChange("fourStar", value)],
      ]} />
      <FilterChecks title="Guest Rating" items={[
        ["wonderful", "Wonderful: 9+", wonderful, (value) => onItemChange("wonderful", value)],
        ["very-good", "Very Good: 8+", veryGood, (value) => onItemChange("veryGood", value)],
      ]} />
      <FilterChecks title="Property Type" items={[
        ["hotel-resort", "Hotels & Resorts", hotelResort, (value) => onItemChange("hotelResort", value)],
        ["boutique-villa", "Boutique Villas", boutiqueVilla, (value) => onItemChange("boutiqueVilla", value)],
      ]} />
      <FilterChecks title="Facilities" items={[
        ["swimming-pool", "Swimming pool", swimmingPool, (value) => onItemChange("swimmingPool", value)],
        ["spa-wellness", "Spa & wellness", spa, (value) => onItemChange("spa", value)],
        ["airport-shuttle", "Airport shuttle", airportShuttle, (value) => onItemChange("airportShuttle", value)],
      ]} />
    </aside>
  );
}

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
