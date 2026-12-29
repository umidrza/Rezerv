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
        <h2 className="text-[24px] font-bold leading-8 tracking-[-0.25px] text-foreground">Property Overview</h2>
        <p className="mt-3 max-w-4xl text-[16px] leading-6 text-muted-foreground">
          {hotel.description || "A refined coastal retreat combining thoughtful hospitality, comfortable rooms, and access to memorable local experiences."}
        </p>
        <div className="mt-4 grid grid-cols-3 rounded-[16px] border border-border bg-card p-4">
          <InfoItem label="Check-in" value={checkIn} />
          <InfoItem label="Check-out" value={checkOut} />
          <InfoItem
            label="Cancellation Policy"
            value={hotel.cancellationPolicy || "Not specified"}
            accent
          />
        </div>
        {hotel.houseRules && (
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            <span className="font-semibold text-foreground">House rules: </span>
            {hotel.houseRules}
          </p>
        )}
      </section>

      <section>
        <h2 className="text-[24px] font-bold leading-8 tracking-[-0.25px] text-foreground">Facilities & Amenities</h2>
        {hotel.facilities.length > 0 ? (
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {hotel.facilities.map((facility) => {
              const Icon = facilityIcons[facility.toLowerCase()] ?? Wifi;
              return (
                <div key={facility} className="flex min-h-11 items-center gap-2 rounded-[10px] border border-border bg-card px-3 text-[13px] font-medium text-foreground">
                  <Icon size={18} aria-hidden="true" /> {facility}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">No facilities listed.</p>
        )}
      </section>

      {(hotel.contactEmail || hotel.contactPhone) && (
        <section>
          <h2 className="text-[24px] font-bold leading-8 tracking-[-0.25px] text-foreground">Contact Information</h2>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {hotel.contactEmail && (
              <a className="hover:text-brand-accent-text" href={`mailto:${hotel.contactEmail}`}>
                {hotel.contactEmail}
              </a>
            )}
            {hotel.contactPhone && (
              <a className="hover:text-brand-accent-text" href={`tel:${hotel.contactPhone}`}>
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
    <div className="border-r border-border px-3 last:border-r-0">
      <p className="text-[12px] font-semibold tracking-[0.2px] text-muted-foreground">{label}</p>
      <p className={`mt-1 text-[14px] font-semibold ${accent ? "text-brand-accent-text" : "text-foreground"}`}>{value}</p>
    </div>
  );
}
