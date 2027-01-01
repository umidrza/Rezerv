import { useCallback, useEffect, useState } from "react";

import type {
  HotelReview,
  CreateHotelReviewRequest,
} from "../types/hotelReview";

import {
  getHotelReviews,
  createHotelReview,
} from "../api/hotelReviewService";
import { canReviewHotel } from "../api/hotelReviewService";
import { getErrorMessage } from "../../../shared/lib/getErrorMessage";

export function useHotelReviews(
  hotelId: string | undefined,
  isCustomer: boolean,
) {
  const [reviews, setReviews] = useState<HotelReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [canReview, setCanReview] = useState(false);
  const [eligibilityLoading, setEligibilityLoading] = useState(false);

  const fetchReviews = useCallback(async () => {
    if (!hotelId) return;

    try {
      setLoading(true);
      setError(null);

      const data = await getHotelReviews(hotelId);
      setReviews(data);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load reviews."));
    } finally {
      setLoading(false);
    }
  }, [hotelId]);

  const checkEligibility = useCallback(async () => {
    if (!hotelId || !isCustomer) {
      setCanReview(false);
      return;
    }

    try {
      setEligibilityLoading(true);

      const result = await canReviewHotel(hotelId);
      setCanReview(result);
    } catch {
      setCanReview(false);
    } finally {
      setEligibilityLoading(false);
    }
  }, [hotelId, isCustomer]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      void checkEligibility();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [checkEligibility]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      void fetchReviews();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [fetchReviews]);

  const submitReview = async (data: CreateHotelReviewRequest) => {
    if (!hotelId || !isCustomer) {
      throw new Error("You must be logged in to submit a review.");
    }

    try {
      setSubmitting(true);
      setError(null);

      const review = await createHotelReview(hotelId, data);

      setReviews((current) => [review, ...current]);

      setCanReview(false);

      return review;
    } catch (err) {
      const message = getErrorMessage(err, "Failed to submit review.");

      setError(message);
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  return {
    reviews,
    loading,
    submitting,
    error,
    submitReview,
    refreshReviews: fetchReviews,
    canReview,
    eligibilityLoading,
  };
}
