export interface RoomType {
  id: string;
  hotelId: string;
  name: string;
  description: string;
  capacity: number;
  pricePerNight: number;
  physicalRoomCount?: number;
  activeRoomCount?: number;
  imageUrl?: string | null;
}

export interface CreateRoomTypeRequest {
  hotelId: string;
  name: string;
  description: string;
  capacity: number;
  pricePerNight: number;
}

export interface UpdateRoomTypeRequest {
  name: string;
  description: string;
  capacity: number;
  pricePerNight: number;
}