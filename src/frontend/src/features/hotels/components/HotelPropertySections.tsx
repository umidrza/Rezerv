import {
  AirVent,
  Dumbbell,
  ParkingCircle,
  Snowflake,
  Utensils,
  Waves,
  Wifi,
  Wind,
} from "lucide-react";

import type { Hotel } from "../../../types/hotel";

interface HotelPropertySectionsProps {
  hotel: Hotel;
}

export default function HotelPropertySections({ hotel }: HotelPropertySectionsProps) {
  return (
    <>
      <section>
        <h2 className="text-[24px] font-bold leading-8 tracking-[-0.25px] text-[#18181b]">Property Overview</h2>
        <p className="mt-3 max-w-4xl text-[16px] leading-6 text-[#52525b]">
          {hotel.description || "A refined coastal retreat combining thoughtful hospitality, comfortable rooms, and access to memorable local experiences."}
        </p>
        <div className="mt-4 grid grid-cols-3 rounded-[16px] border border-[#e4e4e7] bg-white p-4">
          <InfoItem label="Check-in" value="From 3:00 PM" />
          <InfoItem label="Check-out" value="Until 12:00 PM" />
          <InfoItem label="Property Highlight" value="Private Beach & Spa" accent />
        </div>
      </section>

      <section>
        <h2 className="text-[24px] font-bold leading-8 tracking-[-0.25px] text-[#18181b]">Facilities & Amenities</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            [Wifi, "Free Wi-Fi"],
            [Waves, "Swimming pool"],
            [Utensils, "Restaurant"],
            [ParkingCircle, "Valet parking"],
            [Dumbbell, "Fitness center"],
            [Wind, "Thermal spa"],
            [Snowflake, "Air conditioning"],
            [AirVent, "Room service"],
          ].map(([Icon, label]) => (
            <div key={label as string} className="flex h-11 items-center gap-2 rounded-[10px] border border-[#e4e4e7] bg-white px-3 text-[13px] font-medium text-[#18181b]">
              <Icon size={18} /> {label as string}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function InfoItem({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="border-r border-[#f4f4f5] px-3 last:border-r-0">
      <p className="text-[12px] font-semibold tracking-[0.2px] text-[#71717a]">{label}</p>
      <p className={`mt-1 text-[14px] font-semibold ${accent ? "text-[#783200]" : "text-[#18181b]"}`}>{value}</p>
    </div>
  );
}
