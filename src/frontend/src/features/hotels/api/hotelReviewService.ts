import { getJson, postJson } from "../../../shared/api/client";
import type {
  HotelReview,
  CreateHotelReviewRequest,
} from "../types/hotelReview";

export function getHotelReviews(hotelId: string): Promise<HotelReview[]> {
  return getJson<HotelReview[]>(`/hotels/${hotelId}/reviews`);
}

export function createHotelReview(
  hotelId: string,
  data: CreateHotelReviewRequest
): Promise<HotelReview> {
  return postJson<HotelReview>(`/hotels/${hotelId}/reviews`, data);
}

export function canReviewHotel(hotelId: string): Promise<boolean> {
  return getJson<boolean>(
    `/hotels/${hotelId}/reviews/eligibility`
  );
}
