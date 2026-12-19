import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";

import { useAuth } from "../../auth/hooks/useAuth";

import { useHotelDetails } from "../hooks/useHotelDetails";
import { useHotelReviews } from "../hooks/useHotelReviews";

import {
  addFavorite,
  isFavorite as checkIsFavorite,
  removeFavorite,
} from "../../../services/hotelFavoriteService";

import HotelHeader from "../components/HotelHeader";
import HotelRoomList from "../components/HotelRoomList";
import LoadingState from "@/components/LoadingState";
import ErrorMessage from "@/components/ErrorMessage";
import HotelImageGallery from "../components/HotelImageGallery";
import HotelReviewsList from "../components/HotelReviewsList";
import HotelReviewForm from "../components/HotelReviewForm";
import { usePageMetadata } from "../../../hooks/usePageMetadata";

export default function HotelDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();

  const { isAuthenticated, isCustomer } = useAuth();

  const { hotel, roomTypes, loading, error: hotelError } = useHotelDetails(id);

  usePageMetadata({
    title: hotel
      ? `${hotel.name} — Rezerv`
      : "Hotel Details — Rezerv",
    description: hotel
      ? `Explore ${hotel.name} in ${hotel.city}, ${hotel.country}. View rooms, photos, guest reviews, and request a booking.`
      : "View hotel rooms, photos, guest reviews, availability, and reservation details on Rezerv.",
  });

  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [favoriteError, setFavoriteError] = useState("");

  useEffect(() => {
    if (!isCustomer || !id) return;

    checkIsFavorite(id)
      .then(setIsFavorite)
      .catch(() => setFavoriteError("Failed to load favorite status."));
  }, [id, isCustomer]);

  async function handleToggleFavorite() {
    if (!id || favoriteLoading) return;

    setFavoriteLoading(true);
    setFavoriteError("");

    try {
      if (isFavorite) {
        await removeFavorite(id);
        setIsFavorite(false);
      } else {
        await addFavorite(id);
        setIsFavorite(true);
      }
    } catch (error) {
      setFavoriteError(
        error instanceof Error ? error.message : "Failed to update favorite.",
      );
    } finally {
      setFavoriteLoading(false);
    }
  }

  const {
    reviews,
    loading: reviewsLoading,
    error: reviewsError,
    submitting,
    submitReview,
    canReview,
    eligibilityLoading,
  } = useHotelReviews(id, isCustomer);

  if (loading) {
    return <LoadingState message="Loading hotel details..." />;
  }

  if (hotelError || !hotel) {
    return (
      <div className="py-20 text-center">
        <ErrorMessage message={hotelError || "Hotel not found."} />

        <Link
          to="/hotels"
          className="mt-4 inline-block text-orange-600 hover:underline"
        >
          Back to hotels
        </Link>

      </div>
    );
  }

  return (
    <>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/hotels"
          className="mb-6 inline-block text-sm text-orange-600 hover:underline"
        >
          ← Back to hotels
        </Link>

        {searchParams.get("payment") === "cancelled" && (
          <div
            role="status"
            className="mb-6 rounded-lg border border-orange-200 bg-orange-50 p-4 text-sm text-orange-900"
          >
            Checkout was cancelled. Your booking request remains submitted and
            unpaid; it expires after 30 minutes. You can cancel it from My
            Bookings.
          </div>
        )}

        <HotelImageGallery
          hotelId={hotel.id}
          hotelName={hotel.name}
          primaryImageId={hotel.primaryImageId ?? null}
          primaryImageUrl={hotel.primaryImageUrl ?? null}
        />

        <HotelHeader
          hotel={hotel}
          isFavorite={isFavorite}
          onToggleFavorite={isCustomer ? handleToggleFavorite : undefined}
          favoriteLoading={favoriteLoading}
        />

        {favoriteError && (
          <ErrorMessage
            message={favoriteError}
            className="mt-4 text-sm text-red-600"
          />
        )}

        <div className="mt-8">
          <HotelRoomList
            roomTypes={roomTypes}
            hotelId={hotel.id}
          />
        </div>

        <HotelReviewsList
          reviews={reviews}
          loading={reviewsLoading}
          error={reviewsError}
        />

        {isAuthenticated && isCustomer && !eligibilityLoading && canReview && (
          <HotelReviewForm onSubmit={submitReview} submitting={submitting} />
        )}
      </main>

    </>
  );
}
