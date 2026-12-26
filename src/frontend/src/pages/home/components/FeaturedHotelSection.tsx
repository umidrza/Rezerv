import type { RefObject, ReactNode } from "react";

interface FeaturedHotelSectionProps {
  sectionRef: RefObject<HTMLElement | null>;
  featuredFilter: string;
  filters: string[];
  onFilterChange: (filter: string) => void;
  children: ReactNode;
}

export default function FeaturedHotelSection({
  sectionRef,
  featuredFilter,
  filters,
  onFilterChange,
  children,
}: FeaturedHotelSectionProps) {
  return (
    <section className="mx-auto max-w-[1280px] px-6 py-8" ref={sectionRef}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[32px] font-bold tracking-[-0.4px] text-[#18181b]">Featured Hotels</h2>
          <p className="mt-1 text-[14px] text-[#52525b]">Handpicked properties rated highly by recent Rezerv travelers.</p>
        </div>
        <div className="flex flex-wrap gap-1">
          {filters.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => onFilterChange(filter)}
              className={`rounded-full px-3 py-1 text-[13px] font-medium ${featuredFilter === filter ? "bg-[#fff7ed] text-[#783200]" : "border border-[#e4e4e7] text-[#52525b]"}`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>
      {children}
    </section>
  );
}
