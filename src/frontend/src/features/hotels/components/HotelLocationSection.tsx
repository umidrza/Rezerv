import { MapPin } from "lucide-react";

import type { Hotel } from "../types/hotel";

export default function HotelLocationSection({ hotel }: { hotel: Hotel }) {
  return (
    <section>
      <h2 className="text-[24px] font-bold leading-8 tracking-[-0.25px] text-foreground">Location & Nearby</h2>
      <div className="mt-4 grid gap-6 rounded-[16px] border border-border bg-card p-6 sm:grid-cols-2">
        <div className="flex h-48 flex-col items-center justify-center rounded-[10px] border border-border bg-brand-subtle text-center">
          <MapPin size={32} className="text-brand-primary" />
          <p className="mt-2 text-[14px] font-semibold text-foreground">{hotel.address || `${hotel.city}, ${hotel.country}`}</p>
          <p className="text-[12px] font-semibold tracking-[0.2px] text-muted-foreground">Interactive coastal map view</p>
        </div>
        <div className="space-y-3 text-[14px]">
          {[["Beach", "0.6 km"], ["Ferry terminal", "0.9 km"], ["Nearby landmarks", "12.4 km"], ["International airport", "58 km"]].map(([name, distance]) => (
            <div key={name} className="flex justify-between">
              <span className="text-muted-foreground">{name}</span>
              <span className="text-foreground">{distance}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
