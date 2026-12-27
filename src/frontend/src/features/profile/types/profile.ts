export interface UserProfile {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string | null;
  dateOfBirth: string | null;
  countryOrRegion: string | null;
  preferredBedType: string | null;
  floorPreference: string | null;
  specialRequests: string | null;
}

export interface UpdatePersonalInformationRequest {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  dateOfBirth: string | null;
  countryOrRegion: string;
}

export interface UpdateStayPreferencesRequest {
  preferredBedType: string;
  floorPreference: string;
  specialRequests: string;
}
