import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import LoadingState from "../../../shared/components/LoadingState";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import BookingConfirmationModal from "../components/BookingConfirmationModal";
import { useAuth } from "../../auth";
import { useHotelDetails } from "../hooks/useHotelDetails";
import { useHotelReviews } from "../hooks/useHotelReviews";
import { useHotelBooking } from "../hooks/useHotelBooking";
import { usePageMetadata } from "../../../shared/hooks/usePageMetadata";
import HotelDetailsHeader from "../components/HotelDetailsHeader";
import HotelDetailsGallery from "../components/HotelDetailsGallery";
import HotelPropertySections from "../components/HotelPropertySections";
import HotelRoomsSection from "../components/HotelRoomsSection";
import SuccessMessage from "../../../shared/components/SuccessMessage";
import { routes } from "../../../shared/routing/routes";
import { useHotelFavorite } from "../hooks/useHotelFavorite";
import HotelReviewsSection from "../components/HotelReviewsSection";
import HotelLocationSection from "../components/HotelLocationSection";
import { useHotelRoomOptions } from "../hooks/useHotelRoomOptions";
import { useHotelGallery } from "../hooks/useHotelGallery";
import HotelBookingPanel from "../components/HotelBookingPanel";

export default function HotelDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, isCustomer } = useAuth();
  const { hotel, roomTypes, loading, error: hotelError } = useHotelDetails(id);

  usePageMetadata({
    title: hotel
      ? `${hotel.seoTitle || hotel.name} - Rezerv`
      : "Hotel Details - Rezerv",
    description: hotel
      ? hotel.seoDescription || `View rooms, photos, reviews, and availability at ${hotel.name}.`
      : "Hotel details on Rezerv.",
  });

  const {
    isFavorite,
    loading: favoriteLoading,
    error: favoriteError,
    toggleFavorite: handleToggleFavorite,
  } = useHotelFavorite(id);
  const [selectedRoomId, setSelectedRoomId] = useState("");
  const roomOptions = useHotelRoomOptions(roomTypes);
  const { gallery: galleryImages } = useHotelGallery(hotel);

  const reviewsState = useHotelReviews(id, isCustomer);
  const booking = useHotelBooking({
    hotel,
    isAuthenticated,
    onLoginRequired: (draft) => {
      sessionStorage.setItem("bookingDraft", JSON.stringify(draft));
      navigate(routes.login, { state: { from: location } });
    },
  });
  const setBookingRoomId = booking.setSelectedRoomId;

  useEffect(() => {
    if (!selectedRoomId && roomTypes.length > 0) {
      const firstRoom = roomTypes
        .map((roomType) => roomOptions[roomType.id]?.find((room) => room.isActive))
        .find(Boolean);
      if (!firstRoom) return;
      const frame = window.requestAnimationFrame(() => {
        setSelectedRoomId(firstRoom.id);
      });
      return () => window.cancelAnimationFrame(frame);
    }
  }, [roomOptions, roomTypes, selectedRoomId]);

  useEffect(() => {
    if (selectedRoomId) setBookingRoomId(selectedRoomId);
  }, [selectedRoomId, setBookingRoomId]);

  if (loading) return <LoadingState message="Loading hotel details..." />;

  if (hotelError || !hotel) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <ErrorMessage message={hotelError || "Hotel not found."} />
        <Link to={routes.hotels} className="mt-4 inline-block text-sm font-semibold text-brand-accent-text">Back to hotels</Link>
      </div>
    );
  }

  const lowestPrice = roomTypes.length
    ? Math.min(...roomTypes.map((roomType) => roomType.pricePerNight))
    : 320;
  const nights = booking.checkIn && booking.checkOut
    ? Math.max(1, Math.round((new Date(booking.checkOut).getTime() - new Date(booking.checkIn).getTime()) / 86400000))
    : 4;

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6">
        {searchParams.get("payment") === "cancelled" && (
          <SuccessMessage
            message="Checkout was cancelled. Your booking request remains submitted and unpaid."
            className="mb-4 rounded-[10px] border border-brand-primary/30 bg-brand-subtle px-4 py-3 text-sm text-brand-accent-text"
          />
        )}

        <HotelDetailsHeader
          hotel={hotel}
          isFavorite={isFavorite}
          favoriteLoading={favoriteLoading}
          favoriteError={favoriteError}
          onToggleFavorite={handleToggleFavorite}
        />
        <HotelDetailsGallery hotelName={hotel.name} images={galleryImages} />

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-12 lg:col-span-8">
            <HotelPropertySections hotel={hotel} />
            <HotelRoomsSection
              hotelId={hotel.id}
              roomTypes={roomTypes}
              roomOptions={roomOptions}
              selectedRoomId={selectedRoomId}
              onRoomSelect={setSelectedRoomId}
            />

            <HotelReviewsSection
              hotel={hotel}
              isAuthenticated={isAuthenticated}
              isCustomer={isCustomer}
              reviewsState={reviewsState}
            />
            <HotelLocationSection hotel={hotel} />
          </div>

          <HotelBookingPanel
            lowestPrice={lowestPrice}
            nights={nights}
            checkIn={booking.checkIn}
            checkOut={booking.checkOut}
            numberOfGuests={booking.numberOfGuests}
            availabilityLoading={booking.availabilityLoading}
            availabilityConfirmed={booking.availabilityConfirmed}
            availabilityMessage={booking.availabilityMessage}
            bookingLoading={booking.bookingLoading}
            error={booking.error}
            onCheckInChange={booking.setCheckIn}
            onCheckOutChange={booking.setCheckOut}
            onGuestsChange={booking.setNumberOfGuests}
            onCheckAvailability={booking.handleCheckAvailability}
            onBooking={booking.handleBookingClick}
          />
        </div>
      </div>

      <BookingConfirmationModal
        isOpen={booking.showConfirmation}
        hotelName={hotel.name}
        booking={booking.confirmationBooking}
        currency="USD"
        loading={booking.bookingLoading}
        error={booking.error}
        onClose={booking.handleCloseConfirmation}
        onConfirm={booking.handleConfirmBooking}
      />
    </div>
  );
}

