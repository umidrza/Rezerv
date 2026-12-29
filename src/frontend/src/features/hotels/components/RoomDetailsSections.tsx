import { MapPin, Users } from "lucide-react";
import { Link } from "react-router";

import { getAssetUrl } from "../../../shared/api/client";
import type { Hotel } from "../types/hotel";
import type { Room } from "../types/room";
import type { RoomType } from "../types/roomType";
import { hotelDetailsPath } from "../../../shared/routing/routes";

interface RoomDetailsSectionsProps {
  hotel: Hotel;
  roomType: RoomType;
  selectedRoom: Room | null;
}

export default function RoomDetailsSections({
  hotel,
  roomType,
  selectedRoom,
}: RoomDetailsSectionsProps) {
  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-12">
      <section className="rounded-[16px] border border-border bg-card p-6 lg:col-span-8">
        <h2 className="text-[24px] font-bold leading-8 tracking-[-0.25px] text-foreground">About this room</h2>
        {roomType.description ? (
          <p className="mt-3 leading-7 text-muted-foreground">{roomType.description}</p>
        ) : (
          <p className="mt-3 text-muted-foreground">No additional description is available.</p>
        )}
        <div className="mt-5 flex flex-wrap gap-5 text-[14px] text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <Users size={16} className="text-brand-primary" />Up to {roomType.capacity} guests
          </span>
          {selectedRoom && <span>Room {selectedRoom.roomNumber}</span>}
        </div>
      </section>

      <section className="rounded-[16px] border border-border bg-card p-6 lg:col-span-4">
        <h2 className="text-[18px] font-bold text-foreground">Hotel</h2>
        <div className="mt-4 flex items-start gap-4">
          {hotel.primaryImageUrl && (
            <img src={getAssetUrl(hotel.primaryImageUrl)} alt="" className="h-20 w-28 rounded-[10px] object-cover" />
          )}
          <div>
            <Link to={hotelDetailsPath(hotel.id)} aria-label="Harbor Hotel" className="font-semibold text-foreground">
              {hotel.name}
            </Link>
            <p className="mt-1 flex items-center gap-1 text-[13px] text-muted-foreground">
              <MapPin size={14} />{hotel.address}, {hotel.city}, {hotel.country}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
