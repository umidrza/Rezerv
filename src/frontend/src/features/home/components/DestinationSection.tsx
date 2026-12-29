import { ArrowRight } from "lucide-react";

export interface Destination {
  name: string;
  location: string;
  image: string;
  hotels: string;
  average: string;
}

interface DestinationSectionProps {
  destinations: Destination[];
  onViewAll: () => void;
  onSelect: (destination: Destination) => void;
}

export default function DestinationSection({
  destinations,
  onViewAll,
  onSelect,
}: DestinationSectionProps) {
  return (
    <section className="mx-auto max-w-[1280px] px-6 pb-8 pt-28">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-[32px] font-bold tracking-[-0.4px] text-foreground">Popular Destinations</h2>
          <p className="mt-1 text-[14px] text-muted-foreground">Explore sought-after cities and coastal retreats with verified availability.</p>
        </div>
        <button type="button" onClick={onViewAll} className="hidden items-center gap-1 text-[14px] font-semibold text-brand-accent-text sm:flex">
          View all destinations <ArrowRight size={18} />
        </button>
      </div>
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {destinations.map((destination) => (
          <button
            key={destination.name}
            type="button"
            onClick={() => onSelect(destination)}
            className="group relative h-[288px] overflow-hidden rounded-[16px] border border-border bg-[#18181b] text-left"
          >
            <img src={destination.image} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#18181b]/85 via-[#18181b]/20 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4">
              <span className="inline-flex rounded-full bg-card/90 px-2 py-1 text-[12px] font-semibold text-foreground">{destination.hotels}</span>
              <h3 className="mt-1 text-[18px] font-semibold text-white">{destination.name}</h3>
              <p className="text-[12px] font-semibold text-white">Avg. {destination.average} / night</p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
