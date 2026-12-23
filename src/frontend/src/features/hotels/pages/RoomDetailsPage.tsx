import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Heart, MapPin, Share2, Users, X } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router";

import LoadingState from "../../../components/LoadingState";
import ErrorMessage from "../../../components/ErrorMessage";
import ModalShell from "../../../components/ModalShell";
import { useAuth } from "../../auth/hooks/useAuth";
import { getAssetUrl } from "../../../services/api";
import { getHotelById, getRoomTypeById } from "../../../services/hotelService";
import { getRoomsByRoomType } from "../../../services/roomService";
import { checkRoomAvailability, createBooking } from "../../../services/bookingService";
import { formatCurrency } from "../../../utils/formatCurrency";
import type { Hotel } from "../../../types/hotel";
import type { Room } from "../../../types/room";
import type { RoomType } from "../../../types/roomType";

function toInputDate(date: Date) {
    const offset = date.getTimezoneOffset();
    return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

export default function RoomDetailsPage() {
    const { hotelId, roomTypeId } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const { isAuthenticated, isCustomer, isLoading: authLoading } = useAuth();

    const [hotel, setHotel] = useState<Hotel | null>(null);
    const [roomType, setRoomType] = useState<RoomType | null>(null);
    const [rooms, setRooms] = useState<Room[]>([]);
    const [selectedRoomId, setSelectedRoomId] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [checkIn, setCheckIn] = useState("");
    const [checkOut, setCheckOut] = useState("");
    const [numberOfGuests, setNumberOfGuests] = useState(1);
    const [availabilityMessage, setAvailabilityMessage] = useState("");
    const [availabilityConfirmed, setAvailabilityConfirmed] = useState(false);
    const [availabilityLoading, setAvailabilityLoading] = useState(false);
    const [bookingLoading, setBookingLoading] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const [galleryIndex, setGalleryIndex] = useState(0);
    const [lightboxOpen, setLightboxOpen] = useState(false);

    useEffect(() => {
        if (!hotelId || !roomTypeId) return;
        Promise.all([
            getHotelById(hotelId),
            getRoomTypeById(roomTypeId),
            getRoomsByRoomType(roomTypeId),
        ]).then(([hotelResult, roomTypeResult, roomsResult]) => {
            if (roomTypeResult.hotelId !== hotelId) {
                throw new Error("This room type does not belong to the selected hotel.");
            }
            const activeRooms = roomsResult.filter((room) => room.isActive);
            setHotel(hotelResult);
            setRoomType(roomTypeResult);
            setRooms(activeRooms);
            setSelectedRoomId(activeRooms[0]?.id ?? "");

            const draft = sessionStorage.getItem("bookingDraft");
            if (draft) {
                try {
                    const parsed = JSON.parse(draft) as {
                        hotelId: string;
                        roomId: string;
                        checkIn: string;
                        checkOut: string;
                        numberOfGuests: number;
                    };
                    if (parsed.hotelId === hotelId && activeRooms.some((room) => room.id === parsed.roomId)) {
                        setSelectedRoomId(parsed.roomId);
                        setCheckIn(parsed.checkIn);
                        setCheckOut(parsed.checkOut);
                        setNumberOfGuests(parsed.numberOfGuests);
                    }
                } catch {
                    // Ignore malformed drafts.
                } finally {
                    sessionStorage.removeItem("bookingDraft");
                }
            }
        }).catch((err: unknown) => {
            setError(err instanceof Error ? err.message : "Failed to load room details.");
        }).finally(() => setLoading(false));
    }, [hotelId, roomTypeId]);

    function resetAvailability() {
        setAvailabilityConfirmed(false);
        setAvailabilityMessage("");
        setSubmitError("");
    }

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

    function validateRequest(): string | null {
        if (!selectedRoomId) return "Please select an available room.";
        if (!checkIn || !checkOut || checkOut <= checkIn) return "Check-out must be after check-in.";
        if (checkIn < toInputDate(new Date())) return "Check-in cannot be in the past.";
        if (numberOfGuests < 1) return "Please select at least one guest.";
        if (roomType && numberOfGuests > roomType.capacity) {
            return `This room type accommodates up to ${roomType.capacity} guests.`;
        }
        return null;
    }

    async function handleAvailability() {
        const validationError = validateRequest();
        if (validationError) {
            setSubmitError(validationError);
            return;
        }
        setSubmitError("");
        setAvailabilityLoading(true);
        try {
            const result = await checkRoomAvailability({ roomId: selectedRoomId, checkIn, checkOut });
            setAvailabilityConfirmed(result.isAvailable);
            setAvailabilityMessage(result.isAvailable
                ? "This room is available for your selected dates."
                : "This room is not available for your selected dates.");
        } catch (err) {
            setSubmitError(err instanceof Error ? err.message : "Failed to check availability.");
        } finally {
            setAvailabilityLoading(false);
        }
    }

    async function handleBooking() {
        const validationError = validateRequest();
        if (validationError) {
            setSubmitError(validationError);
            return;
        }
        if (!availabilityConfirmed) {
            setSubmitError("Please check availability before submitting.");
            return;
        }
        if (!isAuthenticated || !isCustomer) {
            if (!hotelId) return;
            sessionStorage.setItem("bookingDraft", JSON.stringify({
                hotelId,
                roomId: selectedRoomId,
                checkIn,
                checkOut,
                numberOfGuests,
            }));
            navigate("/login", { state: { from: location } });
            return;
        }

        setBookingLoading(true);
        setSubmitError("");
        try {
            const booking = await createBooking({
                hotelId: hotelId!,
                roomId: selectedRoomId,
                checkIn,
                checkOut,
                numberOfGuests,
            });
            navigate(`/bookings/${booking.id}`);
        } catch (err) {
            setSubmitError(err instanceof Error ? err.message : "Failed to submit booking.");
        } finally {
            setBookingLoading(false);
        }
    }

    if (loading || authLoading) return <LoadingState message="Loading room details..." />;

    if (error || !hotel || !roomType) {
        return (
            <div className="mx-auto max-w-3xl px-4 py-16">
                <ErrorMessage message={error || "Room details not found."} />
                {hotelId && (
                    <Link to={`/hotels/${hotelId}`} className="mt-4 inline-block text-[#783200] hover:underline">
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
        <div className="min-h-screen bg-[#fafafa]">
            <main className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6">
                <nav className="flex items-center gap-1 text-[12px] font-semibold tracking-[0.2px]" aria-label="Breadcrumb">
                    <Link to="/" className="text-[#71717a]">Home</Link>
                    <span className="text-[#71717a]">/</span>
                    <Link to={`/hotels/${hotel.id}`} className="text-[#71717a]">Hotel Details</Link>
                    <span className="text-[#71717a]">/</span>
                    <span className="truncate text-[#18181b]">{roomType.name}</span>
                </nav>

                <div className="mt-3 flex items-start justify-between gap-4">
                    <div>
                        <p className="text-[13px] font-medium tracking-[0.1px] text-[#71717a]">{hotel.name}</p>
                        <h1 className="mt-1 text-[32px] font-bold leading-10 tracking-[-0.4px] text-[#18181b]">{roomType.name}</h1>
                        <p className="mt-1 flex items-center gap-1 text-[13px] font-medium text-[#71717a]">
                            <MapPin size={14} /> {hotel.address}, {hotel.city}, {hotel.country}
                        </p>
                    </div>
                    <div className="hidden items-center gap-2 sm:flex">
                        <button type="button" className="flex h-9 items-center gap-2 rounded-[10px] border border-[#e4e4e7] bg-white px-3 text-[12px] font-semibold text-[#18181b]">
                            <Heart size={16} /> Save
                        </button>
                        <button type="button" onClick={() => navigator.clipboard?.writeText(window.location.href)} className="flex h-9 items-center gap-2 rounded-[10px] border border-[#e4e4e7] bg-white px-3 text-[12px] font-semibold text-[#18181b]">
                            <Share2 size={16} /> Share
                        </button>
                    </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="min-w-0 lg:col-span-8">
                        <button
                            type="button"
                            onClick={() => setLightboxOpen(true)}
                            className="block h-[260px] w-full overflow-hidden rounded-[16px] sm:h-[390px]"
                            aria-label="Open room image gallery"
                        >
                            <img
                                src={galleryImages[galleryIndex] ?? galleryImages[0]}
                                alt={primaryImage?.altText || `${roomType.name} at ${hotel.name}`}
                                className="h-full w-full object-cover"
                            />
                        </button>
                        <div className="mt-3 grid grid-cols-4 gap-2">
                            {galleryImages.slice(0, 4).map((image, index) => (
                                <button
                                    type="button"
                                    key={`${image}-${index}`}
                                    onClick={() => setGalleryIndex(index)}
                                    className={`h-20 overflow-hidden rounded-[10px] border-2 ${galleryIndex === index ? "border-[#c84b09]" : "border-transparent"}`}
                                    aria-label={`View image ${index + 1}`}
                                >
                                    <img src={image} alt="" loading="lazy" className="h-full w-full object-cover" />
                                </button>
                            ))}
                        </div>
                    </div>

                    <aside className="h-fit rounded-[16px] border border-[#e4e4e7] bg-white p-6 lg:col-span-4 lg:sticky lg:top-24">
                        <p className="text-[18px] font-semibold text-[#18181b]">
                            {formatCurrency(roomType.pricePerNight)} <span className="text-[12px] font-normal text-[#71717a]">/ night</span>
                        </p>
                        {rooms.length > 1 && (
                            <label htmlFor="room-details-room" className="mt-4 block text-[12px] font-semibold text-[#52525b]">
                                Room
                                <select
                                    id="room-details-room"
                                    value={selectedRoomId}
                                    onChange={(event) => { setSelectedRoomId(event.target.value); resetAvailability(); }}
                                    className="field-control mt-1 h-10 text-[13px]"
                                >
                                    {rooms.map((room) => <option key={room.id} value={room.id}>Room {room.roomNumber}</option>)}
                                </select>
                            </label>
                        )}
                        <div className="mt-4 grid grid-cols-2 gap-3">
                            <label htmlFor="room-details-check-in" className="text-[12px] font-semibold text-[#52525b]">
                                Check-in
                                <input
                                    id="room-details-check-in"
                                    type="date"
                                    min={toInputDate(new Date())}
                                    value={checkIn}
                                    onChange={(event) => { setCheckIn(event.target.value); resetAvailability(); }}
                                    className="field-control mt-1 h-10 text-[13px]"
                                />
                            </label>
                            <label htmlFor="room-details-check-out" className="text-[12px] font-semibold text-[#52525b]">
                                Check-out
                                <input
                                    id="room-details-check-out"
                                    type="date"
                                    min={checkIn || toInputDate(new Date())}
                                    value={checkOut}
                                    onChange={(event) => { setCheckOut(event.target.value); resetAvailability(); }}
                                    className="field-control mt-1 h-10 text-[13px]"
                                />
                            </label>
                        </div>
                        <label htmlFor="room-details-guests" className="mt-3 block text-[12px] font-semibold text-[#52525b]">
                            Guests
                            <input
                                id="room-details-guests"
                                type="number"
                                min={1}
                                max={roomType.capacity}
                                value={numberOfGuests}
                                onChange={(event) => { setNumberOfGuests(Number(event.target.value)); resetAvailability(); }}
                                className="field-control mt-1 h-10 text-[13px]"
                            />
                        </label>
                        {nights > 0 && (
                            <div className="mt-4 border-t border-[#f4f4f5] pt-4">
                                <p className="flex justify-between text-[13px] text-[#52525b]"><span>{nights} night(s)</span><span>{formatCurrency(estimatedTotal)}</span></p>
                                <p className="mt-2 text-[11px] text-[#71717a]">Estimated total; final confirmed price is provided after availability is confirmed.</p>
                            </div>
                        )}
                        {availabilityMessage && (
                            <p role="status" className={`mt-4 text-[12px] ${availabilityConfirmed ? "text-green-700" : "text-red-600"}`}>{availabilityMessage}</p>
                        )}
                        {submitError && <ErrorMessage message={submitError} className="mt-4 text-[12px] text-red-600" />}
                        <button type="button" onClick={handleAvailability} disabled={availabilityLoading} className="mt-4 h-10 w-full rounded-[10px] border border-[#e4e4e7] text-[13px] font-semibold text-[#783200] disabled:opacity-50">
                            {availabilityLoading ? "Checking…" : "Check availability"}
                        </button>
                        <button type="button" onClick={handleBooking} disabled={bookingLoading} className="mt-2 h-10 w-full rounded-[10px] bg-[#c84b09] text-[14px] font-semibold text-white disabled:opacity-50">
                            {bookingLoading ? "Submitting…" : "Request booking"}
                        </button>
                    </aside>
                </div>

                <div className="mt-8 grid gap-8 lg:grid-cols-12">
                    <section className="rounded-[16px] border border-[#e4e4e7] bg-white p-6 lg:col-span-8">
                        <h2 className="text-[24px] font-bold leading-8 tracking-[-0.25px] text-[#18181b]">About this room</h2>
                        {roomType.description ? (
                            <p className="mt-3 leading-7 text-[#52525b]">{roomType.description}</p>
                        ) : (
                            <p className="mt-3 text-[#71717a]">No additional description is available.</p>
                        )}
                        <div className="mt-5 flex flex-wrap gap-5 text-[14px] text-[#52525b]">
                            <span className="inline-flex items-center gap-2"><Users size={16} className="text-[#c84b09]" />Up to {roomType.capacity} guests</span>
                            {selectedRoom && <span>Room {selectedRoom.roomNumber}</span>}
                        </div>
                    </section>

                    <section className="rounded-[16px] border border-[#e4e4e7] bg-white p-6 lg:col-span-4">
                        <h2 className="text-[18px] font-bold text-[#18181b]">Hotel</h2>
                        <div className="mt-4 flex items-start gap-4">
                            {hotel.primaryImageUrl && (
                                <img src={getAssetUrl(hotel.primaryImageUrl)} alt="" className="h-20 w-28 rounded-[10px] object-cover" />
                            )}
                            <div>
                                <Link to={`/hotels/${hotel.id}`} aria-label="Harbor Hotel" className="font-semibold text-[#18181b]">{hotel.name}</Link>
                                <p className="mt-1 flex items-center gap-1 text-[13px] text-[#52525b]"><MapPin size={14} />{hotel.address}, {hotel.city}, {hotel.country}</p>
                            </div>
                        </div>
                    </section>
                </div>
            </main>

            {lightboxOpen && galleryImages.length > 0 && (
                <ModalShell aria-labelledby="room-gallery-title" onEscapeKeyDown={() => setLightboxOpen(false)}>
                    <div className="relative flex h-full w-full items-center justify-center" onClick={() => setLightboxOpen(false)}>
                        <h2 id="room-gallery-title" className="sr-only">{roomType.name} image gallery</h2>
                        <button type="button" aria-label="Close gallery" onClick={(event) => { event.stopPropagation(); setLightboxOpen(false); }} className="absolute right-5 top-5 rounded-full p-2 text-white">
                            <X aria-hidden="true" />
                        </button>
                        <button type="button" aria-label="Previous image" onClick={(event) => { event.stopPropagation(); setGalleryIndex((index) => index === 0 ? galleryImages.length - 1 : index - 1); }} className="absolute left-4 rounded-full p-2 text-white">
                            <ChevronLeft aria-hidden="true" />
                        </button>
                        <img src={galleryImages[galleryIndex] ?? galleryImages[0]} alt={primaryImage?.altText || roomType.name} className="max-h-[85vh] max-w-[90vw] object-contain" onClick={(event) => event.stopPropagation()} />
                        <button type="button" aria-label="Next image" onClick={(event) => { event.stopPropagation(); setGalleryIndex((index) => index === galleryImages.length - 1 ? 0 : index + 1); }} className="absolute right-4 rounded-full p-2 text-white">
                            <ChevronRight aria-hidden="true" />
                        </button>
                        <p className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-sm text-white" role="status" aria-live="polite">
                            {galleryIndex + 1} / {galleryImages.length}
                        </p>
                    </div>
                </ModalShell>
            )}
        </div>
    );
}
