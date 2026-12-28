export interface RoomType {
  id: string;
  hotelId: string;
  name: string;
  description: string;
  capacity: number;
  roomSizeSquareMeters?: number;
  maximumAdults?: number;
  maximumChildren?: number;
  beds?: RoomTypeBed[];
  amenities?: string[];
  pricePerNight: number;
  physicalRoomCount?: number;
  activeRoomCount?: number;
  imageUrl?: string | null;
}

export interface RoomTypeBed {
  bedType: string;
  quantity: number;
}

export interface CreateRoomTypeWizardRequest {
  hotelId: string;
  name: string;
  description: string;
  roomSizeSquareMeters: number;
  numberOfPhysicalRooms: number;
  maximumAdults: number;
  maximumChildren: number;
  roomNumberPrefix: string;
  floor: number;
  beds: RoomTypeBed[];
  amenities: string[];
  pricePerNight: number;
  images: File[];
}

export interface CreateRoomTypeRequest {
  hotelId: string;
  name: string;
  description: string;
  capacity: number;
  pricePerNight: number;
  roomSizeSquareMeters?: number;
  maximumAdults?: number;
  maximumChildren?: number;
  beds?: RoomTypeBed[];
  amenities?: string[];
}

export interface UpdateRoomTypeRequest {
  name: string;
  description: string;
  capacity: number;
  pricePerNight: number;
  roomSizeSquareMeters?: number;
  maximumAdults?: number;
  maximumChildren?: number;
  beds?: RoomTypeBed[];
  amenities?: string[];
}