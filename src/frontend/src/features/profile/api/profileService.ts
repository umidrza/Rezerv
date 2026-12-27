import { getJson, putJson } from "../../../shared/api/client";
import type {
  UpdatePersonalInformationRequest,
  UpdateStayPreferencesRequest,
  UserProfile,
} from "../types/profile";

export function getUserProfile(): Promise<UserProfile> {
  return getJson<UserProfile>("/profile");
}

export function updatePersonalInformation(
  request: UpdatePersonalInformationRequest,
): Promise<UserProfile> {
  return putJson<UserProfile>("/profile/personal-information", request);
}

export function updateStayPreferences(
  request: UpdateStayPreferencesRequest,
): Promise<UserProfile> {
  return putJson<UserProfile>("/profile/stay-preferences", request);
}
