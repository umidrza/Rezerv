import { apiRequest, getJson, postJson, putJson } from "../../../shared/api/client";
import type {
  HotelRegistration,
  HotelRegistrationImage,
  SaveHotelRegistrationDraftRequest,
} from "../types/hotelRegistration";

export function saveHotelRegistrationDraft(
  data: SaveHotelRegistrationDraftRequest["data"],
  registrationId?: string,
): Promise<HotelRegistration> {
  const body = { data };
  return registrationId
    ? putJson<HotelRegistration>(
        `/hotel-registrations/${encodeURIComponent(registrationId)}/draft`,
        body,
      )
    : postJson<HotelRegistration>("/hotel-registrations/drafts", body);
}

export function getMyHotelRegistrations(
  signal?: AbortSignal,
): Promise<HotelRegistration[]> {
  return getJson<HotelRegistration[]>("/hotel-registrations/mine", { signal });
}

export function getMyHotelRegistration(
  registrationId: string,
  signal?: AbortSignal,
): Promise<HotelRegistration> {
  return getJson<HotelRegistration>(
    `/hotel-registrations/mine/${encodeURIComponent(registrationId)}`,
    { signal },
  );
}

export function uploadHotelRegistrationImage(
  registrationId: string,
  file: File,
): Promise<HotelRegistrationImage> {
  const formData = new FormData();
  formData.append("file", file);

  return apiRequest<HotelRegistrationImage>(
    `/hotel-registrations/${encodeURIComponent(registrationId)}/images`,
    {
      method: "POST",
      body: formData,
    },
  );
}

export function submitHotelRegistration(
  registrationId: string,
): Promise<HotelRegistration> {
  return postJson<HotelRegistration>(
    `/hotel-registrations/${encodeURIComponent(registrationId)}/submit`,
  );
}

export function getPendingHotelRegistrations(
  signal?: AbortSignal,
): Promise<HotelRegistration[]> {
  return getJson<HotelRegistration[]>("/hotel-registrations/pending", { signal });
}

export function approveHotelRegistration(
  registrationId: string,
): Promise<HotelRegistration> {
  return postJson<HotelRegistration>(
    `/hotel-registrations/${encodeURIComponent(registrationId)}/approve`,
  );
}

export function rejectHotelRegistration(
  registrationId: string,
  reason: string,
): Promise<HotelRegistration> {
  return postJson<HotelRegistration>(
    `/hotel-registrations/${encodeURIComponent(registrationId)}/reject`,
    { reason },
  );
}
