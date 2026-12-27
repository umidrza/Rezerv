export interface Hotel {
  id: string;
  name: string;
  description: string;
  address: string;
  city: string;
  country: string;
  starRating: number;
  hotelType: string;
  contactEmail: string;
  contactPhone: string;
  seoTitle: string;
  seoDescription: string;
  checkInTime: string;
  checkOutTime: string;
  cancellationPolicy: string;
  houseRules: string;
  facilities: string[];
  updatedAt: string;
  primaryImageId: string | null;
  primaryImageUrl: string | null;
  isActive: boolean;
  averageRating: number;
  reviewCount: number;
}

export interface SearchHotelsParams {
  city?: string;
  country?: string;
  starRating?: number;
  minimumAverageRating?: number;
  sortBy?: string;
  sortDescending?: boolean;
  checkIn?: string;
  checkOut?: string;
  numberOfGuests?: number;
  page?: number;
  pageSize?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface UpdateHotelRequest {
  name: string;
  description: string;
  address: string;
  city: string;
  country: string;
  starRating: number;
  hotelType: string;
  contactEmail: string;
  contactPhone: string;
  seoTitle: string;
  seoDescription: string;
  checkInTime: string;
  checkOutTime: string;
  cancellationPolicy: string;
  houseRules: string;
  facilities: string[];
  primaryImageUrl?: string;
}

export interface HotelImage {
  id: string;
  hotelId: string;
  imageUrl: string;
}

export interface CreateHotelImageRequest {
  hotelId: string;
  file: File;
}
