export interface RoomTypeAvailabilityDay {
  date: string;
  totalInventory: number;
  reservedInventory: number;
  availableInventory: number;
  isBlocked: boolean;
}

export interface RoomTypeAvailabilityCalendar {
  roomTypeId: string;
  roomTypeName: string;
  physicalRoomCount: number;
  days: RoomTypeAvailabilityDay[];
}
