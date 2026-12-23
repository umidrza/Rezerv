import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import {
  AirVent,
  Dumbbell,
  Heart,
  MapPin,
  ParkingCircle,
  Share2,
  Snowflake,
  Utensils,
  Waves,
  Wifi,
  Wind,
} from "lucide-react";

import LoadingState from "../../../components/LoadingState";
import ErrorMessage from "../../../components/ErrorMessage";
import BookingConfirmationModal from "../components/BookingConfirmationModal";
import HotelReviewForm from "../components/HotelReviewForm";
import { useAuth } from "../../auth/hooks/useAuth";
import { useHotelDetails } from "../hooks/useHotelDetails";
import { useHotelReviews } from "../hooks/useHotelReviews";
import { useHotelBooking } from "../hooks/useHotelBooking";
import { getAssetUrl } from "../../../services/api";
import { getRoomsByRoomType } from "../../../services/roomService";
import { getHotelImages } from "../../../services/hotelImageService";
import { addFavorite, isFavorite as checkIsFavorite, removeFavorite } from "../../../services/hotelFavoriteService";
import type { Room } from "../../../types/room";
import { usePageMetadata } from "../../../hooks/usePageMetadata";

export default function HotelDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, isCustomer } = useAuth();
  const { hotel, roomTypes, loading, error: hotelError } = useHotelDetails(id);

  usePageMetadata({
    title: hotel ? `${hotel.name} - Rezerv` : "Hotel Details - Rezerv",
    description: hotel ? `View rooms, photos, reviews, and availability at ${hotel.name}.` : "Hotel details on Rezerv.",
  });

  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [favoriteError, setFavoriteError] = useState("");
  const [selectedRoomId, setSelectedRoomId] = useState("");
  const [roomOptions, setRoomOptions] = useState<Record<string, Room[]>>({});
  const [hotelGallery, setHotelGallery] = useState<string[]>([]);

  useEffect(() => {
    if (!isCustomer || !id) return;
    checkIsFavorite(id)
      .then(setIsFavorite)
      .catch(() => setFavoriteError("Failed to load favorite status."));
  }, [id, isCustomer]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    getHotelImages(id)
      .then((images) => {
        if (active) setHotelGallery(images.map((image) => getAssetUrl(image.imageUrl)));
      })
      .catch(() => {
        if (active) setHotelGallery([]);
      });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    let active = true;
    Promise.all(roomTypes.map(async (roomType) => [roomType.id, await getRoomsByRoomType(roomType.id)] as const))
      .then((entries) => {
        if (active) setRoomOptions(Object.fromEntries(entries));
      })
      .catch(() => {
        if (active) setRoomOptions({});
      });
    return () => {
      active = false;
    };
  }, [roomTypes]);

  async function handleToggleFavorite() {
    if (!id || favoriteLoading) return;
    setFavoriteLoading(true);
    setFavoriteError("");
    try {
      if (isFavorite) await removeFavorite(id);
      else await addFavorite(id);
      setIsFavorite((current) => !current);
    } catch (error) {
      setFavoriteError(error instanceof Error ? error.message : "Failed to update favorite.");
    } finally {
      setFavoriteLoading(false);
    }
  }

  const reviewsState = useHotelReviews(id, isCustomer);
  const booking = useHotelBooking({
    hotel,
    isAuthenticated,
    onLoginRequired: (draft) => {
      sessionStorage.setItem("bookingDraft", JSON.stringify(draft));
      navigate("/login", { state: { from: location } });
    },
  });

  useEffect(() => {
    if (!selectedRoomId && roomTypes.length > 0) {
      const firstRoom = roomTypes
        .map((roomType) => roomOptions[roomType.id]?.find((room) => room.isActive))
        .find(Boolean);
      if (firstRoom) setSelectedRoomId(firstRoom.id);
    }
  }, [roomOptions, roomTypes, selectedRoomId]);

  useEffect(() => {
    if (selectedRoomId) booking.setSelectedRoomId(selectedRoomId);
  }, [selectedRoomId, booking.setSelectedRoomId]);

  if (loading) return <LoadingState message="Loading hotel details..." />;

  if (hotelError || !hotel) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <ErrorMessage message={hotelError || "Hotel not found."} />
        <Link to="/hotels" className="mt-4 inline-block text-sm font-semibold text-[#783200]">Back to hotels</Link>
      </div>
    );
  }

  const galleryImages = hotelGallery.length
    ? hotelGallery
    : [
        hotel.primaryImageUrl ? getAssetUrl(hotel.primaryImageUrl) : "/images/hotel-exterior.png",
        "/images/hotel-pool.png",
        "/images/hotel-ocean-suite.png",
        "/images/hotel-garden-room.png",
        "/images/hotel-bathroom.png",
      ];

  const lowestPrice = roomTypes.length
    ? Math.min(...roomTypes.map((roomType) => roomType.pricePerNight))
    : 320;
  const nights = booking.checkIn && booking.checkOut
    ? Math.max(1, Math.round((new Date(booking.checkOut).getTime() - new Date(booking.checkIn).getTime()) / 86400000))
    : 4;

  return (
    <div className="min-h-screen bg-[#fafafa]">
      <main className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6">
        {searchParams.get("payment") === "cancelled" && (
          <div role="status" className="mb-4 rounded-[10px] border border-[#fed7aa] bg-[#fff7ed] px-4 py-3 text-sm text-[#783200]">
            Checkout was cancelled. Your booking request remains submitted and unpaid.
          </div>
        )}

        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[12px] font-semibold tracking-[0.2px]">
          <Link to="/" className="text-[#71717a]">Home</Link>
          <span className="text-[#71717a]">/</span>
          <Link to="/hotels" className="text-[#71717a]">Explore Hotels</Link>
          <span className="text-[#71717a]">/</span>
          <span className="truncate text-[#18181b]">{hotel.name}</span>
        </nav>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[32px] font-bold leading-10 tracking-[-0.4px] text-[#18181b]">{hotel.name}</h1>
              <span className="text-[13px] tracking-[0.1px] text-[#c84b09]">★</span>
              <span className="text-[13px] text-[#71717a]">{hotel.starRating} star</span>
              <span className="sr-only">{hotel.averageRating.toFixed(1)}</span>
            </div>
            <p className="mt-1 flex items-center gap-1 text-[13px] font-medium tracking-[0.1px] text-[#71717a]">
              <MapPin size={14} /> {hotel.address}, {hotel.city}, {hotel.country}
            </p>
            <p className="mt-1 text-[13px] text-[#71717a]">
              ({hotel.reviewCount} {hotel.reviewCount === 1 ? "review" : "reviews"})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-[10px] bg-[#c84b09] px-3 py-2 text-[13px] font-medium text-white">{hotel.averageRating.toFixed(1)} / 10</span>
            <button type="button" onClick={handleToggleFavorite} disabled={favoriteLoading} className="flex h-9 items-center gap-2 rounded-[10px] border border-[#e4e4e7] bg-white px-3 text-[12px] font-semibold text-[#18181b]">
              <Heart size={16} className={isFavorite ? "fill-[#c84b09] text-[#c84b09]" : ""} /> {isFavorite ? "Saved" : "Save"}
            </button>
            <button type="button" onClick={() => navigator.clipboard?.writeText(window.location.href)} className="flex h-9 items-center gap-2 rounded-[10px] border border-[#e4e4e7] bg-white px-3 text-[12px] font-semibold text-[#18181b]">
              <Share2 size={16} /> Share
            </button>
          </div>
        </div>
        {favoriteError && <ErrorMessage message={favoriteError} className="mt-3" />}

        <div className="mt-5 grid grid-cols-1 gap-3 overflow-hidden rounded-[16px] lg:grid-cols-4 lg:grid-rows-2">
          {hotelGallery.length > 0 && (
            <img
              src={galleryImages[0]}
              alt={`${hotel.name}, photo 1 of ${hotelGallery.length}`}
              className="sr-only"
            />
          )}
          <img src={galleryImages[0]} alt={`${hotel.name}, photo 1 of ${Math.max(galleryImages.length, 5)}`} className="h-64 w-full object-cover lg:col-span-2 lg:row-span-2 lg:h-[384px]" />
          {galleryImages.slice(1, 5).map((image, index) => (
            <img key={image} src={image} alt={`${hotel.name}, photo ${index + 2} of ${Math.max(galleryImages.length, 5)}`} className="hidden h-[186px] w-full object-cover lg:block" />
          ))}
          <button type="button" className="absolute hidden" aria-hidden="true" />
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-12 lg:col-span-8">
            <section>
              <h2 className="text-[24px] font-bold leading-8 tracking-[-0.25px] text-[#18181b]">Property Overview</h2>
              <p className="mt-3 max-w-4xl text-[16px] leading-6 text-[#52525b]">{hotel.description || "A refined coastal retreat combining thoughtful hospitality, comfortable rooms, and access to memorable local experiences."}</p>
              <div className="mt-4 grid grid-cols-3 rounded-[16px] border border-[#e4e4e7] bg-white p-4">
                <InfoItem label="Check-in" value="From 3:00 PM" />
                <InfoItem label="Check-out" value="Until 12:00 PM" />
                <InfoItem label="Property Highlight" value="Private Beach & Spa" accent />
              </div>
            </section>

            <section>
              <h2 className="text-[24px] font-bold leading-8 tracking-[-0.25px] text-[#18181b]">Facilities & Amenities</h2>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {[
                  [Wifi, "Free Wi-Fi"],
                  [Waves, "Swimming pool"],
                  [Utensils, "Restaurant"],
                  [ParkingCircle, "Valet parking"],
                  [Dumbbell, "Fitness center"],
                  [Wind, "Thermal spa"],
                  [Snowflake, "Air conditioning"],
                  [AirVent, "Room service"],
                ].map(([Icon, label]) => (
                  <div key={label as string} className="flex h-11 items-center gap-2 rounded-[10px] border border-[#e4e4e7] bg-white px-3 text-[13px] font-medium text-[#18181b]">
                    <Icon size={18} /> {label as string}
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h2 className="text-[24px] font-bold leading-8 tracking-[-0.25px] text-[#18181b]">Available Rooms</h2>
              <div className="mt-4 space-y-4">
                {roomTypes.map((roomType, index) => {
                  const activeRooms = (roomOptions[roomType.id] ?? []).filter((room) => room.isActive);
                  const firstRoom = activeRooms[0];
                  const selected = firstRoom ? selectedRoomId === firstRoom.id : false;
                  return (
                    <article key={roomType.id} className={`grid overflow-hidden rounded-[16px] border bg-white p-4 sm:grid-cols-12 ${selected ? "border-[#c84b09]" : "border-[#e4e4e7]"}`}>
                      <img
                        src={index === 0 ? "/images/hotel-ocean-suite.png" : "/images/hotel-garden-room.png"}
                        alt={roomType.name}
                        className="h-44 w-full rounded-[10px] object-cover sm:col-span-4"
                      />
                      <div className="mt-4 sm:col-span-5 sm:mt-0 sm:px-4">
                        <h3 className="text-[20px] font-semibold tracking-[-0.15px] text-[#18181b]">{roomType.name}</h3>
                        <p className="mt-1 text-[13px] font-medium tracking-[0.1px] text-[#52525b]">{roomType.description || `${roomType.capacity * 21} m² · 1 King Bed · Max ${roomType.capacity} Guests`}</p>
                        <div className="mt-3 flex flex-wrap gap-1">
                          <span className="rounded-full bg-[#f0fdf4] px-2 py-1 text-[12px] font-semibold text-[#005320]">Free cancellation</span>
                          {index === 0 && <span className="rounded-full bg-[#fff7ed] px-2 py-1 text-[12px] font-semibold text-[#783200]">Breakfast included</span>}
                        </div>
                        {activeRooms[0] && (
                          <p className="mt-2 text-[12px] font-semibold text-[#71717a]">Room {activeRooms[0].roomNumber}</p>
                        )}
                      </div>
                      <div className="mt-4 flex items-end justify-between sm:col-span-3 sm:mt-0 sm:flex-col sm:items-end">
                        <div className="text-right"><p className="text-[18px] font-semibold text-[#18181b]">${roomType.pricePerNight}</p><p className="text-[12px] font-semibold tracking-[0.2px] text-[#71717a]">per night</p></div>
                        {firstRoom ? (
                          <button type="button" onClick={() => setSelectedRoomId(firstRoom.id)} className={`rounded-[10px] px-4 py-2 text-[14px] font-semibold ${selected ? "bg-[#c84b09] text-white" : "bg-[#fff7ed] text-[#783200]"}`}>
                            {selected ? "Selected" : "Select Room"}
                          </button>
                        ) : (
                          <span className="text-xs text-[#71717a]">Unavailable</span>
                        )}
                        <Link aria-label="View Room Details" to={`/hotels/${hotel.id}/rooms/${roomType.id}`} className="text-[12px] font-semibold tracking-[0.2px] text-[#783200]">Room details →</Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            <section>
              <div className="flex items-center justify-between">
                <h2 aria-label={`Guest Reviews (${reviewsState.reviews.length})`} className="text-[24px] font-bold leading-8 tracking-[-0.25px] text-[#18181b]">Guest Reviews</h2>
                <span className="rounded-[10px] bg-[#c84b09] px-3 py-1 text-[14px] font-semibold text-white">{hotel.averageRating.toFixed(1)} / 10 Wonderful</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 rounded-[16px] border border-[#e4e4e7] bg-white p-4">
                {[["Cleanliness", "9.7"], ["Location", "9.6"], ["Service", "9.5"], ["Value", "9.2"]].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between text-[13px]"><span className="font-medium text-[#52525b]">{label}</span><span className="font-medium text-[#18181b]">{value}</span></div>
                ))}
              </div>
              {reviewsState.reviews.slice(0, 2).map((review) => (
                <article key={review.id} className="mt-3 rounded-[16px] border border-[#e4e4e7] bg-white p-4">
                  <div className="flex items-center justify-between"><h3 className="text-[14px] font-semibold text-[#18181b]">{review.userName}</h3><span className="text-[12px] text-[#71717a]">{new Date(review.createdAt).toLocaleDateString()}</span></div>
                  <p className="mt-2 text-[13px] leading-5 text-[#52525b]">{review.comment}</p>
                </article>
              ))}
              {reviewsState.reviews.length === 0 && (
                <p className="mt-3 text-[14px] text-[#71717a]">No reviews yet. Be the first to review this hotel!</p>
              )}
              {isAuthenticated && isCustomer && !reviewsState.eligibilityLoading && reviewsState.canReview && (
                <HotelReviewForm onSubmit={reviewsState.submitReview} submitting={reviewsState.submitting} />
              )}
            </section>

            <section>
              <h2 className="text-[24px] font-bold leading-8 tracking-[-0.25px] text-[#18181b]">Location & Nearby</h2>
              <div className="mt-4 grid gap-6 rounded-[16px] border border-[#e4e4e7] bg-white p-6 sm:grid-cols-2">
                <div className="flex h-48 flex-col items-center justify-center rounded-[10px] border border-[#e4e4e7] bg-[#fff7ed] text-center">
                  <MapPin size={32} className="text-[#c84b09]" />
                  <p className="mt-2 text-[14px] font-semibold text-[#18181b]">{hotel.address || `${hotel.city}, ${hotel.country}`}</p>
                  <p className="text-[12px] font-semibold tracking-[0.2px] text-[#71717a]">Interactive coastal map view</p>
                </div>
                <div className="space-y-3 text-[14px]">
                  {[["Beach", "0.6 km"], ["Ferry terminal", "0.9 km"], ["Nearby landmarks", "12.4 km"], ["International airport", "58 km"]].map(([name, distance]) => (
                    <div key={name} className="flex justify-between"><span className="text-[#52525b]">{name}</span><span className="text-[#18181b]">{distance}</span></div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          <aside className="h-fit rounded-[16px] border border-[#e4e4e7] bg-white p-6 lg:col-span-4 lg:sticky lg:top-24">
            <p className="text-[18px] font-semibold text-[#18181b]">${lowestPrice} <span className="text-[12px] text-[#71717a]">/ night</span></p>
            <p className="mt-1 text-[12px] font-semibold text-[#71717a]">Available</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <label className="text-[12px] font-semibold text-[#52525b]">Check-in
                <input type="date" value={booking.checkIn} onChange={(event) => booking.setCheckIn(event.target.value)} className="field-control mt-1 h-10 text-[13px]" />
              </label>
              <label className="text-[12px] font-semibold text-[#52525b]">Check-out
                <input type="date" value={booking.checkOut} onChange={(event) => booking.setCheckOut(event.target.value)} className="field-control mt-1 h-10 text-[13px]" />
              </label>
            </div>
            <label className="mt-3 block text-[12px] font-semibold text-[#52525b]">Guests
              <select value={booking.numberOfGuests} onChange={(event) => booking.setNumberOfGuests(Number(event.target.value))} className="field-control mt-1 h-10 text-[13px]">
                {[1, 2, 3, 4].map((guests) => <option key={guests} value={guests}>{guests} {guests === 1 ? "Guest" : "Guests"}</option>)}
              </select>
            </label>
            <div className="mt-4 border-t border-[#f4f4f5] pt-4">
              <p className="flex justify-between text-[13px] text-[#52525b]"><span>Base {nights} nights</span><span>${lowestPrice * nights}</span></p>
              <p className="mt-1 flex justify-between text-[13px] text-[#52525b]"><span>Taxes</span><span>${Math.round(lowestPrice * nights * 0.15)}</span></p>
              <p className="mt-3 flex justify-between text-[18px] font-bold text-[#18181b]"><span>Total</span><span>${Math.round(lowestPrice * nights * 1.15)}</span></p>
            </div>
            {booking.availabilityMessage && <p className={`mt-3 text-[12px] ${booking.availabilityConfirmed ? "text-green-700" : "text-red-600"}`}>{booking.availabilityMessage}</p>}
            {booking.error && <ErrorMessage message={booking.error} className="mt-3 text-[12px] text-red-600" />}
            <button type="button" onClick={booking.handleCheckAvailability} disabled={booking.availabilityLoading} className="mt-4 h-10 w-full rounded-[10px] border border-[#e4e4e7] text-[13px] font-semibold text-[#783200] disabled:opacity-50">
              {booking.availabilityLoading ? "Checking..." : "Check availability"}
            </button>
            <button type="button" onClick={booking.handleBookingClick} disabled={booking.bookingLoading} className="mt-2 h-10 w-full rounded-[10px] bg-[#c84b09] text-[14px] font-semibold text-white disabled:opacity-50">
              {booking.bookingLoading ? "Submitting..." : "Reserve Now"}
            </button>
            <p className="mt-3 text-[11px] text-[#71717a]">No payment will be taken until you confirm.</p>
          </aside>
        </div>
      </main>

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

function InfoItem({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="border-r border-[#f4f4f5] px-3 last:border-r-0">
      <p className="text-[12px] font-semibold tracking-[0.2px] text-[#71717a]">{label}</p>
      <p className={`mt-1 text-[14px] font-semibold ${accent ? "text-[#783200]" : "text-[#18181b]"}`}>{value}</p>
    </div>
  );
}
