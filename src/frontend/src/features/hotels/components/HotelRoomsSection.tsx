import { Link } from "react-router";

import type { Room } from "../../../types/room";
import type { RoomType } from "../../../types/roomType";
import { roomDetailsPath } from "../../../constants/routes";
import { formatCurrency } from "../../../utils/formatCurrency";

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
      <h2 className="text-[24px] font-bold leading-8 tracking-[-0.25px] text-[#18181b]">Available Rooms</h2>
      <div className="mt-4 space-y-4">
        {roomTypes.map((roomType, index) => {
          const activeRooms = (roomOptions[roomType.id] ?? []).filter((room) => room.isActive);
          const firstRoom = activeRooms[0];
          const selected = firstRoom ? selectedRoomId === firstRoom.id : false;

          return (
            <article
              key={roomType.id}
              className={`grid overflow-hidden rounded-[16px] border bg-white p-4 sm:grid-cols-12 ${selected ? "border-[#c84b09]" : "border-[#e4e4e7]"}`}
            >
              <img
                src={index === 0 ? "/images/hotel-ocean-suite.png" : "/images/hotel-garden-room.png"}
                alt={roomType.name}
                className="h-44 w-full rounded-[10px] object-cover sm:col-span-4"
              />
              <div className="mt-4 sm:col-span-5 sm:mt-0 sm:px-4">
                <h3 className="text-[20px] font-semibold tracking-[-0.15px] text-[#18181b]">{roomType.name}</h3>
                <p className="mt-1 text-[13px] font-medium tracking-[0.1px] text-[#52525b]">
                  {roomType.description || `${roomType.capacity * 21} m² · 1 King Bed · Max ${roomType.capacity} Guests`}
                </p>
                <div className="mt-3 flex flex-wrap gap-1">
                  <span className="rounded-full bg-[#f0fdf4] px-2 py-1 text-[12px] font-semibold text-[#005320]">Free cancellation</span>
                  {index === 0 && <span className="rounded-full bg-[#fff7ed] px-2 py-1 text-[12px] font-semibold text-[#783200]">Breakfast included</span>}
                </div>
                {activeRooms[0] && (
                  <p className="mt-2 text-[12px] font-semibold text-[#71717a]">Room {activeRooms[0].roomNumber}</p>
                )}
              </div>
              <div className="mt-4 flex items-end justify-between sm:col-span-3 sm:mt-0 sm:flex-col sm:items-end">
                <div className="text-right">
                  <p className="text-[18px] font-semibold text-[#18181b]">{formatCurrency(roomType.pricePerNight)}</p>
                  <p className="text-[12px] font-semibold tracking-[0.2px] text-[#71717a]">per night</p>
                </div>
                {firstRoom ? (
                  <button
                    type="button"
                    onClick={() => onRoomSelect(firstRoom.id)}
                    className={`rounded-[10px] px-4 py-2 text-[14px] font-semibold ${selected ? "bg-[#c84b09] text-white" : "bg-[#fff7ed] text-[#783200]"}`}
                  >
                    {selected ? "Selected" : "Select Room"}
                  </button>
                ) : (
                  <span className="text-xs text-[#71717a]">Unavailable</span>
                )}
                <Link
                  aria-label="View Room Details"
                  to={roomDetailsPath(hotelId, roomType.id)}
                  className="text-[12px] font-semibold tracking-[0.2px] text-[#783200]"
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
