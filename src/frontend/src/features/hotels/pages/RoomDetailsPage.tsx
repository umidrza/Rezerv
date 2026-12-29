import { useEffect, useState } from "react";
import { Heart, MapPin, Share2 } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router";

import LoadingState from "../../../shared/components/LoadingState";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import { useAuth } from "../../auth";
import { getAssetUrl } from "../../../shared/api/client";
import RoomDetailsGallery from "../components/RoomDetailsGallery";
import RoomDetailsSections from "../components/RoomDetailsSections";
import Breadcrumbs from "../../../shared/components/layout/Breadcrumbs";
import { routes, hotelDetailsPath, bookingDetailsPath } from "../../../shared/routing/routes";
import { useBookingFlow } from "../../bookings";
import RoomBookingPanel from "../components/RoomBookingPanel";
import { useRoomDetails } from "../hooks/useRoomDetails";

export default function RoomDetailsPage() {
    const { hotelId, roomTypeId } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const { isAuthenticated, isCustomer, isLoading: authLoading } = useAuth();

    const { hotel, roomType, rooms, loading, error } = useRoomDetails(hotelId, roomTypeId);
    const [galleryIndex, setGalleryIndex] = useState(0);
    const [lightboxOpen, setLightboxOpen] = useState(false);

    const flow = useBookingFlow({
        hotelId,
        roomCapacity: roomType?.capacity,
        isAuthenticated: isAuthenticated && isCustomer,
        onLoginRequired: (draft) => {
            sessionStorage.setItem("bookingDraft", JSON.stringify(draft));
            navigate(routes.login, { state: { from: location } });
        },
    });

    const {
        selectedRoomId,
        setSelectedRoomId,
        checkIn,
        setCheckIn,
        checkOut,
        setCheckOut,
        numberOfGuests,
        setNumberOfGuests,
        availabilityLoading,
        availabilityConfirmed,
        availabilityMessage,
        bookingLoading,
        error: submitError,
        resetAvailability,
        handleCheckAvailability,
        submitBooking,
    } = flow;

    useEffect(() => {
        if (rooms.length === 0) return;
        if (!rooms.some((room) => room.id === selectedRoomId)) {
            setSelectedRoomId(rooms[0].id);
        }
    }, [rooms, selectedRoomId, setSelectedRoomId]);

    const selectedRoom = rooms.find((room) => room.id === selectedRoomId) ?? null;
    const images = (selectedRoom?.images ?? [])
        .slice()
        .sort((a, b) => a.displayOrder - b.displayOrder);
    const orderedImages = images.length
        ? [...images.filter((image) => image.isPrimary), ...images.filter((image) => !image.isPrimary)]
        : [];
    const primaryImage = orderedImages[galleryIndex] ?? orderedImages[0];

    const fallbackImages = [
        "/images/hotel-ocean-suite.png",
        "/images/hotel-pool.png",
        "/images/hotel-garden-room.png",
        "/images/hotel-bathroom.png",
    ];

    async function handleBooking() {
        const booking = await submitBooking();
        if (booking) {
            navigate(bookingDetailsPath(booking.id));
        }
    }

    if (loading || authLoading) return <LoadingState message="Loading room details..." />;

    if (error || !hotel || !roomType) {
        return (
            <div className="mx-auto max-w-3xl px-4 py-16">
                <ErrorMessage message={error || "Room details not found."} />
                {hotelId && (
                    <Link to={hotelDetailsPath(hotelId)} className="mt-4 inline-block text-brand-accent-text hover:underline">
                        Back to hotel
                    </Link>
                )}
            </div>
        );
    }

    const nights = checkIn && checkOut && checkOut > checkIn
        ? Math.round((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86_400_000)
        : 0;
    const estimatedTotal = nights * roomType.pricePerNight;
    const galleryImages = orderedImages.length
        ? orderedImages.map((image) => getAssetUrl(image.imageUrl))
        : fallbackImages;

    return (
        <div className="min-h-screen bg-background">
            <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6">
                <Breadcrumbs items={[
                    { label: "Home", to: "/" },
                    { label: "Hotel Details", to: hotelDetailsPath(hotel.id) },
                    { label: roomType.name },
                ]} />

                <div className="mt-3 flex items-start justify-between gap-4">
                    <div>
                        <p className="text-[13px] font-medium tracking-[0.1px] text-muted-foreground">{hotel.name}</p>
                        <h1 className="mt-1 text-[32px] font-bold leading-10 tracking-[-0.4px] text-foreground">{roomType.name}</h1>
                        <p className="mt-1 flex items-center gap-1 text-[13px] font-medium text-muted-foreground">
                            <MapPin size={14} /> {hotel.address}, {hotel.city}, {hotel.country}
                        </p>
                    </div>
                    <div className="hidden items-center gap-2 sm:flex">
                        <button type="button" className="flex h-9 items-center gap-2 rounded-[10px] border border-border bg-card px-3 text-[12px] font-semibold text-foreground">
                            <Heart size={16} /> Save
                        </button>
                        <button type="button" onClick={() => navigator.clipboard?.writeText(window.location.href)} className="flex h-9 items-center gap-2 rounded-[10px] border border-border bg-card px-3 text-[12px] font-semibold text-foreground">
                            <Share2 size={16} /> Share
                        </button>
                    </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <RoomDetailsGallery
                        roomTypeName={roomType.name}
                        hotelName={hotel.name}
                        images={galleryImages}
                        galleryIndex={galleryIndex}
                        lightboxOpen={lightboxOpen}
                        primaryAltText={primaryImage?.altText}
                        onGalleryIndexChange={setGalleryIndex}
                        onLightboxOpenChange={setLightboxOpen}
                    />

                    <RoomBookingPanel
                        roomType={roomType}
                        rooms={rooms}
                        selectedRoomId={selectedRoomId}
                        checkIn={checkIn}
                        checkOut={checkOut}
                        numberOfGuests={numberOfGuests}
                        nights={nights}
                        estimatedTotal={estimatedTotal}
                        availabilityLoading={availabilityLoading}
                        availabilityConfirmed={availabilityConfirmed}
                        availabilityMessage={availabilityMessage}
                        bookingLoading={bookingLoading}
                        submitError={submitError}
                        onSelectedRoomChange={(roomId) => { setSelectedRoomId(roomId); resetAvailability(); }}
                        onCheckInChange={(value) => { setCheckIn(value); resetAvailability(); }}
                        onCheckOutChange={(value) => { setCheckOut(value); resetAvailability(); }}
                        onGuestsChange={(value) => { setNumberOfGuests(value); resetAvailability(); }}
                        onCheckAvailability={handleCheckAvailability}
                        onBooking={handleBooking}
                    />
                </div>

                <RoomDetailsSections
                    hotel={hotel}
                    roomType={roomType}
                    selectedRoom={selectedRoom}
                />
            </div>
        </div>
    );
}
