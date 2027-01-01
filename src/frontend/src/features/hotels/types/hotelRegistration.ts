export type HotelRegistrationStatus =
  | "Draft"
  | "PendingReview"
  | "Approved"
  | "Rejected";

export interface HotelRegistrationData {
  name: string | null;
  description: string | null;
  hotelType: string | null;
  starRating: number | null;
  contactEmail: string | null;
  contactPhone: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  facilities: string[];
  checkInTime: string | null;
  checkOutTime: string | null;
  cancellationPolicy: string | null;
  houseRules: string | null;
  imageUrls: string[];
}

export interface RegistrationForm {
  name: string;
  description: string;
  hotelType: string;
  starRating: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  city: string;
  country: string;
  facilities: string[];
  checkInTime: string;
  checkOutTime: string;
  cancellationPolicy: string;
  houseRules: string;
  imageUrls: string[];
}

export interface HotelRegistration {
  id: string;
  managerId: string;
  hotelId: string | null;
  status: HotelRegistrationStatus;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
  data: HotelRegistrationData;
}

export interface HotelRegistrationImage {
  imageUrl: string;
}

export interface SaveHotelRegistrationDraftRequest {
  data: HotelRegistrationData;
}
