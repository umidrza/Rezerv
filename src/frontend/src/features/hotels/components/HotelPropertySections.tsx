import {
  AirVent,
  Dumbbell,
  ParkingCircle,
  Snowflake,
  Utensils,
  Waves,
  Wifi,
  Wind,
  type LucideIcon,
} from "lucide-react";

import type { Hotel } from "../types/hotel";

interface HotelPropertySectionsProps {
  hotel: Hotel;
}

export default function HotelPropertySections({ hotel }: HotelPropertySectionsProps) {
  const checkIn = formatTime(hotel.checkInTime, "From");
  const checkOut = formatTime(hotel.checkOutTime, "Until");

  return (
    <>
      <section>
        <h2 className="text-[24px] font-bold leading-8 tracking-[-0.25px] text-[#18181b]">Property Overview</h2>
        <p className="mt-3 max-w-4xl text-[16px] leading-6 text-[#52525b]">
          {hotel.description || "A refined coastal retreat combining thoughtful hospitality, comfortable rooms, and access to memorable local experiences."}
        </p>
        <div className="mt-4 grid grid-cols-3 rounded-[16px] border border-[#e4e4e7] bg-white p-4">
          <InfoItem label="Check-in" value={checkIn} />
          <InfoItem label="Check-out" value={checkOut} />
          <InfoItem
            label="Cancellation Policy"
            value={hotel.cancellationPolicy || "Not specified"}
            accent
          />
        </div>
        {hotel.houseRules && (
          <p className="mt-3 text-sm leading-6 text-[#52525b]">
            <span className="font-semibold text-[#18181b]">House rules: </span>
            {hotel.houseRules}
          </p>
        )}
      </section>

      <section>
        <h2 className="text-[24px] font-bold leading-8 tracking-[-0.25px] text-[#18181b]">Facilities & Amenities</h2>
        {hotel.facilities.length > 0 ? (
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {hotel.facilities.map((facility) => {
              const Icon = facilityIcons[facility.toLowerCase()] ?? Wifi;
              return (
                <div key={facility} className="flex min-h-11 items-center gap-2 rounded-[10px] border border-[#e4e4e7] bg-white px-3 text-[13px] font-medium text-[#18181b]">
                  <Icon size={18} aria-hidden="true" /> {facility}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-3 text-sm text-[#71717a]">No facilities listed.</p>
        )}
      </section>

      {(hotel.contactEmail || hotel.contactPhone) && (
        <section>
          <h2 className="text-[24px] font-bold leading-8 tracking-[-0.25px] text-[#18181b]">Contact Information</h2>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#52525b]">
            {hotel.contactEmail && (
              <a className="hover:text-[#783200]" href={`mailto:${hotel.contactEmail}`}>
                {hotel.contactEmail}
              </a>
            )}
            {hotel.contactPhone && (
              <a className="hover:text-[#783200]" href={`tel:${hotel.contactPhone}`}>
                {hotel.contactPhone}
              </a>
            )}
          </div>
        </section>
      )}
    </>
  );
}

const facilityIcons: Record<string, LucideIcon> = {
  "wi-fi": Wifi,
  wifi: Wifi,
  pool: Waves,
  restaurant: Utensils,
  parking: ParkingCircle,
  "fitness center": Dumbbell,
  spa: Wind,
  "room service": AirVent,
  "air conditioning": Snowflake,
};

function formatTime(value: string, prefix: string): string {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return "Not specified";

  const hours = Number(match[1]);
  const minutes = match[2];
  const hour12 = hours % 12 || 12;
  const meridiem = hours >= 12 ? "PM" : "AM";
  return `${prefix} ${hour12}:${minutes} ${meridiem}`;
}

function InfoItem({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="border-r border-[#f4f4f5] px-3 last:border-r-0">
      <p className="text-[12px] font-semibold tracking-[0.2px] text-[#71717a]">{label}</p>
      <p className={`mt-1 text-[14px] font-semibold ${accent ? "text-[#783200]" : "text-[#18181b]"}`}>{value}</p>
    </div>
  );
}
