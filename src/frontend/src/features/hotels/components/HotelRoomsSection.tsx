import { Link } from "react-router";

import type { Room } from "../types/room";
import type { RoomType } from "../types/roomType";
import { roomDetailsPath } from "../../../shared/routing/routes";
import { formatCurrency } from "../../../shared/lib/formatCurrency";

interface HotelRoomsSectionProps {
  hotelId: string;
  roomTypes: RoomType[];
  roomOptions: Record<string, Room[]>;
  selectedRoomId: string;
  onRoomSelect: (roomId: string) => void;
}

export default function HotelRoomsSection({
  hotelId,
  roomTypes,
  roomOptions,
  selectedRoomId,
  onRoomSelect,
}: HotelRoomsSectionProps) {
  return (
    <section>
      <h2 className="text-[24px] font-bold leading-8 tracking-[-0.25px] text-foreground">Available Rooms</h2>
      <div className="mt-4 space-y-4">
        {roomTypes.map((roomType, index) => {
          const activeRooms = (roomOptions[roomType.id] ?? []).filter((room) => room.isActive);
          const firstRoom = activeRooms[0];
          const selected = firstRoom ? selectedRoomId === firstRoom.id : false;

          return (
            <article
              key={roomType.id}
              className={`grid overflow-hidden rounded-[16px] border bg-card p-4 sm:grid-cols-12 ${selected ? "border-brand-primary" : "border-border"}`}
            >
              <img
                src={index === 0 ? "/images/hotel-ocean-suite.png" : "/images/hotel-garden-room.png"}
                alt={roomType.name}
                className="h-44 w-full rounded-[10px] object-cover sm:col-span-4"
              />
              <div className="mt-4 sm:col-span-5 sm:mt-0 sm:px-4">
                <h3 className="text-[20px] font-semibold tracking-[-0.15px] text-foreground">{roomType.name}</h3>
                <p className="mt-1 text-[13px] font-medium tracking-[0.1px] text-muted-foreground">
                  {roomType.description || `${roomType.capacity * 21} m² · 1 King Bed · Max ${roomType.capacity} Guests`}
                </p>
                <div className="mt-3 flex flex-wrap gap-1">
                  <span className="rounded-full bg-green-50 dark:bg-green-950 px-2 py-1 text-[12px] font-semibold text-green-800 dark:text-green-200">Free cancellation</span>
                  {index === 0 && <span className="rounded-full bg-brand-subtle px-2 py-1 text-[12px] font-semibold text-brand-accent-text">Breakfast included</span>}
                </div>
                {activeRooms[0] && (
                  <p className="mt-2 text-[12px] font-semibold text-muted-foreground">Room {activeRooms[0].roomNumber}</p>
                )}
              </div>
              <div className="mt-4 flex items-end justify-between sm:col-span-3 sm:mt-0 sm:flex-col sm:items-end">
                <div className="text-right">
                  <p className="text-[18px] font-semibold text-foreground">{formatCurrency(roomType.pricePerNight)}</p>
                  <p className="text-[12px] font-semibold tracking-[0.2px] text-muted-foreground">per night</p>
                </div>
                {firstRoom ? (
                  <button
                    type="button"
                    onClick={() => onRoomSelect(firstRoom.id)}
                    className={`rounded-[10px] px-4 py-2 text-[14px] font-semibold ${selected ? "bg-brand-primary dark:text-brand-primary-foreground text-white" : "bg-brand-subtle text-brand-accent-text"}`}
                  >
                    {selected ? "Selected" : "Select Room"}
                  </button>
                ) : (
                  <span className="text-xs text-muted-foreground">Unavailable</span>
                )}
                <Link
                  aria-label="View Room Details"
                  to={roomDetailsPath(hotelId, roomType.id)}
                  className="text-[12px] font-semibold tracking-[0.2px] text-brand-accent-text"
                >
                  Room details →
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
