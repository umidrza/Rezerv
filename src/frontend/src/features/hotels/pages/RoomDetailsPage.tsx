import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, MapPin, Users, X } from "lucide-react";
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
            const activeRooms = roomsResult.filter(room => room.isActive);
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
                    if (parsed.hotelId === hotelId && activeRooms.some(room => room.id === parsed.roomId)) {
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
    }

    const selectedRoom = rooms.find(room => room.id === selectedRoomId) ?? null;
    const images = (selectedRoom?.images ?? [])
        .slice()
        .sort((a, b) => (a.displayOrder - b.displayOrder));
    const orderedImages = images.length
        ? [...images.filter(image => image.isPrimary), ...images.filter(image => !image.isPrimary)]
        : [];
    const primaryImage = orderedImages[galleryIndex] ?? orderedImages[0];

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
                    <Link to={`/hotels/${hotelId}`} className="mt-4 inline-block text-orange-700 hover:underline">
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

    return (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <nav className="mb-5 text-sm text-slate-500" aria-label="Breadcrumb">
                <Link to="/hotels" className="hover:text-orange-700">Hotels</Link>
                <span className="mx-2">/</span>
                <Link to={`/hotels/${hotel.id}`} className="hover:text-orange-700">{hotel.name}</Link>
                <span className="mx-2">/</span>
                <span className="text-slate-800">{roomType.name}</span>
            </nav>

            <header className="mb-6">
                <p className="text-sm text-orange-700">{hotel.name}</p>
                <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">{roomType.name}</h1>
            </header>

            {orderedImages.length > 0 ? (
                <section className="mb-8">
                    <button
                        type="button"
                        onClick={() => setLightboxOpen(true)}
                        className="block w-full overflow-hidden rounded-2xl"
                        aria-label="Open room image gallery"
                    >
                        <img
                            src={getAssetUrl(primaryImage.imageUrl)}
                            alt={primaryImage.altText || `${roomType.name} at ${hotel.name}`}
                            className="h-[280px] w-full object-cover sm:h-[420px]"
                        />
                    </button>
                    <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
                        {orderedImages.map((image, index) => (
                            <button
                                type="button"
                                key={image.id}
                                onClick={() => setGalleryIndex(index)}
                                className={`overflow-hidden rounded-lg border-2 ${galleryIndex === index ? "border-orange-500" : "border-transparent"}`}
                                aria-label={`View image ${index + 1}`}
                            >
                                <img src={getAssetUrl(image.imageUrl)} alt="" loading="lazy" className="h-20 w-full object-cover" />
                            </button>
                        ))}
                    </div>
                    <p className="mt-2 text-sm text-slate-500">{galleryIndex + 1} / {orderedImages.length} photos</p>
                </section>
            ) : (
                <div className="mb-8 flex h-72 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                    No room photos available
                </div>
            )}

            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
                <div className="space-y-8">
                    <section className="rounded-2xl border border-slate-200 bg-white p-6">
                        <h2 className="text-xl font-semibold text-slate-950">About this room</h2>
                        {roomType.description ? (
                            <p className="mt-3 leading-7 text-slate-600">{roomType.description}</p>
                        ) : (
                            <p className="mt-3 text-slate-500">No additional description is available.</p>
                        )}
                        <div className="mt-5 flex flex-wrap gap-5 text-sm text-slate-700">
                            <span className="inline-flex items-center gap-2"><Users className="h-4 w-4 text-orange-700" />Up to {roomType.capacity} guests</span>
                            {selectedRoom && <span>Room {selectedRoom.roomNumber}</span>}
                        </div>
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white p-6">
                        <h2 className="text-xl font-semibold text-slate-950">Hotel</h2>
                        <div className="mt-4 flex items-start gap-4">
                            {hotel.primaryImageUrl && (
                                <img src={getAssetUrl(hotel.primaryImageUrl)} alt="" className="h-20 w-28 rounded-lg object-cover" />
                            )}
                            <div>
                                <Link to={`/hotels/${hotel.id}`} className="font-semibold text-slate-900 hover:text-orange-700">{hotel.name}</Link>
                                <p className="mt-1 inline-flex items-center gap-1 text-sm text-slate-600"><MapPin className="h-4 w-4" />{hotel.address}, {hotel.city}, {hotel.country}</p>
                            </div>
                        </div>
                    </section>
                </div>

                <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-24">
                    <p className="text-2xl font-bold text-orange-700">{formatCurrency(roomType.pricePerNight)} <span className="text-sm font-normal text-slate-500">/ night</span></p>
                    {rooms.length > 1 && (
                        <label htmlFor="room-details-room" className="mt-5 block text-sm font-medium text-slate-700">
                            Room
                            <select id="room-details-room" value={selectedRoomId} onChange={event => { setSelectedRoomId(event.target.value); resetAvailability(); }} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2">
                                {rooms.map(room => <option key={room.id} value={room.id}>Room {room.roomNumber}</option>)}
                            </select>
                        </label>
                    )}
                    <div className="mt-4 grid grid-cols-2 gap-3">
                        <label htmlFor="room-details-check-in" className="text-sm font-medium text-slate-700">Check-in
                            <input id="room-details-check-in" type="date" min={toInputDate(new Date())} value={checkIn} onChange={event => { setCheckIn(event.target.value); resetAvailability(); }} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2" />
                        </label>
                        <label htmlFor="room-details-check-out" className="text-sm font-medium text-slate-700">Check-out
                            <input id="room-details-check-out" type="date" min={checkIn || toInputDate(new Date())} value={checkOut} onChange={event => { setCheckOut(event.target.value); resetAvailability(); }} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2" />
                        </label>
                    </div>
                    <label htmlFor="room-details-guests" className="mt-4 block text-sm font-medium text-slate-700">
                        Guests
                        <input id="room-details-guests" type="number" min={1} max={roomType.capacity} value={numberOfGuests} onChange={event => { setNumberOfGuests(Number(event.target.value)); resetAvailability(); }} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2" />
                    </label>
                    {nights > 0 && (
                        <div className="mt-5 rounded-lg bg-slate-50 p-4 text-sm">
                            <div className="flex justify-between"><span>{nights} night(s)</span><span>{formatCurrency(estimatedTotal)}</span></div>
                            <p className="mt-2 text-xs text-slate-500">Estimated total; final confirmed price is provided by the reservation system.</p>
                        </div>
                    )}
                    {availabilityMessage && (
                        <p role="status" className={`mt-4 text-sm ${availabilityConfirmed ? "text-green-700" : "text-red-600"}`}>{availabilityMessage}</p>
                    )}
                    {submitError && <ErrorMessage message={submitError} className="mt-4 text-sm text-red-600" />}
                    <button type="button" onClick={handleAvailability} disabled={availabilityLoading} className="mt-5 w-full rounded-lg border border-orange-700 px-4 py-3 text-sm font-semibold text-orange-700 disabled:opacity-50">
                        {availabilityLoading ? "Checking…" : "Check availability"}
                    </button>
                    <button type="button" onClick={handleBooking} disabled={bookingLoading} className="mt-3 w-full rounded-lg bg-orange-700 px-4 py-3 text-sm font-semibold text-white hover:bg-orange-800 disabled:opacity-50">
                        {bookingLoading ? "Submitting…" : "Request booking"}
                    </button>
                </aside>
            </div>

            {lightboxOpen && primaryImage && (
                <ModalShell
                    aria-labelledby="room-gallery-title"
                    onEscapeKeyDown={() => setLightboxOpen(false)}
                >
                    <div
                        className="relative flex h-full w-full items-center justify-center"
                        onClick={() => setLightboxOpen(false)}
                    >
                        <h2 id="room-gallery-title" className="sr-only">
                            {roomType.name} image gallery
                        </h2>
                        <button
                            type="button"
                            aria-label="Close gallery"
                            onClick={event => {
                                event.stopPropagation();
                                setLightboxOpen(false);
                            }}
                            className="absolute right-5 top-5 rounded-full p-2 text-white"
                        >
                            <X aria-hidden="true" />
                        </button>
                        <button
                            type="button"
                            aria-label="Previous image"
                            onClick={event => {
                                event.stopPropagation();
                                setGalleryIndex(index =>
                                    index === 0 ? orderedImages.length - 1 : index - 1
                                );
                            }}
                            className="absolute left-4 rounded-full p-2 text-white"
                        >
                            <ChevronLeft aria-hidden="true" />
                        </button>
                        <img
                            src={getAssetUrl(primaryImage.imageUrl)}
                            alt={primaryImage.altText || roomType.name}
                            className="max-h-[85vh] max-w-[90vw] object-contain"
                            onClick={event => event.stopPropagation()}
                        />
                        <button
                            type="button"
                            aria-label="Next image"
                            onClick={event => {
                                event.stopPropagation();
                                setGalleryIndex(index =>
                                    index === orderedImages.length - 1 ? 0 : index + 1
                                );
                            }}
                            className="absolute right-4 rounded-full p-2 text-white"
                        >
                            <ChevronRight aria-hidden="true" />
                        </button>
                        <p className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-sm text-white" role="status" aria-live="polite">
                            {galleryIndex + 1} / {orderedImages.length}
                        </p>
                    </div>
                </ModalShell>
            )}
        </div>
    );
}
