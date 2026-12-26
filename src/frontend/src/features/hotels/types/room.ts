export interface Room {
    id: string;
    roomTypeId: string;
    roomNumber: string;
    floor: number;
    isActive: boolean;
    primaryImageId?: string | null;
    images?: RoomImage[];
}

export interface RoomImage {
    id: string;
    roomId: string;
    imageUrl: string;
    altText: string;
    displayOrder: number;
    isPrimary: boolean;
    createdAt: string;
}

export interface CreateRoomRequest {
    roomTypeId: string;
    roomNumber: string;
    floor: number;
}

export interface UpdateRoomRequest {
    roomNumber: string;
    floor: number;
}

export interface CheckRoomAvailabilityRequest {
    roomId: string;
    checkIn: string;
    checkOut: string;
}

export interface CheckRoomAvailabilityResponse {
    isAvailable: boolean;
}