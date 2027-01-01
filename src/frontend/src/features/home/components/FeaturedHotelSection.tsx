import type { RefObject, ReactNode } from "react";

interface FeaturedHotelSectionProps {
  sectionRef: RefObject<HTMLElement | null>;
  featuredFilter: string;
  filters: readonly { value: string; label: string }[];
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
          <h2 className="text-[32px] font-bold tracking-[-0.4px] text-foreground">Featured Hotels</h2>
          <p className="mt-1 text-[14px] text-muted-foreground">Handpicked properties rated highly by recent Rezerv travelers.</p>
        </div>
        <div className="flex flex-wrap gap-1">
          {filters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              aria-pressed={featuredFilter === filter.value}
              onClick={() => onFilterChange(filter.value)}
              className={`min-h-10 rounded-full px-3 py-1.5 text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${featuredFilter === filter.value ? "bg-brand-subtle text-brand-accent-text" : "border border-border text-muted-foreground"}`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>
      {children}
    </section>
  );
}
