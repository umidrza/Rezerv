
import { useState } from "react";
import { Link, useParams } from "react-router";
import {
    ArrowLeft,
    Mail,
    Phone,
    Download,
} from "lucide-react";

import LoadingState from "../../../shared/components/LoadingState";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import ConfirmDialog from "../../../shared/components/ConfirmDialog";
import {
    hotelBookingsPath,
    routes,
} from "../../../shared/routing/routes";
import BookingStatusBadge from "../components/BookingStatusBadge";

import { useBookingDetails } from "../hooks/useBookingDetails";
import { useBookingActions } from "../hooks/useBookingActions";
import { useAuth } from "../../auth";
import {
    calculateNights,
    formatBookingDate,
    getStatusLabel,
} from "../utils/bookingUtils";
import { formatCurrency } from "../../../shared/lib/formatCurrency";

function shortBookingId(id: string) {
    const suffix = id.replace(/^RZ-?/i, "").slice(-6).toUpperCase();
    return `RZ-${suffix}`;
}

function formatDateTime(date: string) {
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return date;
    return parsed.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

export default function BookingDetailsPage() {
    const { id } = useParams<{ id: string }>();
    const { booking, loading, error } = useBookingDetails(id);
    const { isCustomer, isHotelManager, isAdmin } = useAuth();
    const {
        processingBookingId,
        processingAction,
        error: actionError,
        executeAction,
    } = useBookingActions();
    const [displayStatus, setDisplayStatus] = useState<string | null>(null);
    const [showCancelDialog, setShowCancelDialog] = useState(false);
    const [note, setNote] = useState("");
    const [notes, setNotes] = useState<string[]>([]);

    if (loading) {
        return <LoadingState message="Loading booking details..." />;
    }

    if (error) {
        return (
            <div className="mx-auto max-w-3xl px-4 py-12">
                <ErrorMessage message={error} />
            </div>
        );
    }

    if (!booking) {
        return (
            <div className="py-12 text-center text-muted-foreground">
                Booking not found.
            </div>
        );
    }

    const activeBooking = booking;
    const status = displayStatus ?? getStatusLabel(activeBooking.status);
    const nights = calculateNights(activeBooking.checkIn, activeBooking.checkOut);
    const canCancel =
        isCustomer && (status === "Submitted" || status === "Approved");
    const backTo =
        isHotelManager || isAdmin
            ? hotelBookingsPath(activeBooking.hotelId)
            : routes.myBookings;

    async function handleCancel() {
        setShowCancelDialog(false);
        const success = await executeAction(activeBooking.id, "cancel");
        if (success) setDisplayStatus("Cancelled");
    }

    function addNote() {
        const cleanedNote = note.trim();
        if (!cleanedNote) return;
        setNotes((current) => [cleanedNote, ...current]);
        setNote("");
    }

    function downloadFolio() {
        const folio = [
            `Booking: ${shortBookingId(activeBooking.id)}`,
            `Hotel: ${activeBooking.hotelName}`,
            `Room: ${activeBooking.roomTypeName} - Unit ${activeBooking.roomNumber}`,
            `Stay: ${formatBookingDate(activeBooking.checkIn)} to ${formatBookingDate(activeBooking.checkOut)}`,
            `Guests: ${activeBooking.numberOfGuests}`,
            `Nights: ${nights}`,
            `Total: ${formatCurrency(activeBooking.totalPrice)}`,
            `Status: ${status}`,
        ].join("\n");
        const url = URL.createObjectURL(
            new Blob([folio], { type: "text/plain;charset=utf-8" }),
        );
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = `${shortBookingId(activeBooking.id)}-folio.txt`;
        anchor.click();
        URL.revokeObjectURL(url);
    }

    return (
        <div className="min-h-[calc(100vh-64px)] bg-background">
            <div className="mx-auto w-full max-w-[1280px] px-4 py-5 sm:px-6 lg:px-8">
                <Link
                    to={backTo}
                    className="inline-flex items-center gap-2 text-[11px] font-semibold text-muted-foreground hover:text-brand-accent-text"
                >
                    <ArrowLeft size={13} aria-hidden="true" />
                    {isHotelManager || isAdmin
                        ? "Back to All Bookings"
                        : "← Back to my bookings"}
                </Link>

                <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <h1
                            aria-label="Booking Details"
                            className="text-[22px] font-bold tracking-[-0.35px] text-foreground"
                        >
                            {shortBookingId(activeBooking.id)}
                        </h1>
                        <BookingStatusBadge
                            status={status}
                            variant="dashboard"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        {canCancel && (
                            <button
                                type="button"
                                onClick={() => setShowCancelDialog(true)}
                                disabled={processingBookingId !== null}
                                className="h-9 rounded-[8px] border border-border bg-card px-3 text-[10px] font-bold text-muted-foreground hover:bg-surface-hover disabled:opacity-50"
                            >
                                {processingBookingId === activeBooking.id &&
                                processingAction === "cancel"
                                    ? "Cancelling..."
                                    : "Cancel Booking"}
                            </button>
                        )}
                        {(isHotelManager || isAdmin) && status === "Approved" && (
                            <button
                                type="button"
                                disabled
                                title="Check-in processing is handled by the hotel front desk."
                                className="h-9 rounded-[8px] bg-brand-primary dark:text-brand-primary-foreground px-3 text-[10px] font-bold text-white opacity-80"
                            >
                                Check In Guest
                            </button>
                        )}
                    </div>
                </div>
                <p className="mt-1 text-[10px] text-muted-foreground">
                    Booked on {formatDateTime(activeBooking.createdAt)}
                </p>

                <ErrorMessage
                    message={actionError}
                    className="mt-3"
                />

                <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(260px,0.8fr)]">
                    <div className="min-w-0 space-y-4">
                        <section className="rounded-[12px] border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                            <h2 className="text-[16px] font-bold tracking-[-0.2px] text-foreground">
                                Stay &amp; Room Assignment
                            </h2>
                            <div className="mt-3 grid gap-4 sm:grid-cols-[170px_minmax(0,1fr)]">
                                <img
                                    src="/images/hotel-garden-room.png"
                                    alt={`${activeBooking.roomTypeName} at ${activeBooking.hotelName}`}
                                    className="h-[132px] w-full rounded-[10px] object-cover"
                                />
                                <div
                                    role="group"
                                    aria-label={`${nights} ${nights === 1 ? "night" : "nights"} stay`}
                                    className="grid gap-x-5 gap-y-3 text-[10px] sm:grid-cols-2"
                                >
                                    <div>
                                        <p className="text-[9px] font-bold uppercase text-muted-foreground">
                                            Room category
                                        </p>
                                        <p className="mt-1 font-bold text-brand-accent-text">
                                            {activeBooking.roomTypeName}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[9px] font-bold uppercase text-muted-foreground">
                                            Assigned physical unit
                                        </p>
                                        <p className="mt-1 font-semibold text-muted-foreground">
                                            {activeBooking.roomNumber}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[9px] font-bold uppercase text-muted-foreground">
                                            Check-in
                                        </p>
                                        <p className="mt-1 font-semibold text-muted-foreground">
                                            {formatBookingDate(activeBooking.checkIn)}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[9px] font-bold uppercase text-muted-foreground">
                                            Check-out
                                        </p>
                                        <p className="mt-1 font-semibold text-muted-foreground">
                                            {formatBookingDate(activeBooking.checkOut)}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[9px] font-bold uppercase text-muted-foreground">
                                            Duration
                                        </p>
                                        <p className="mt-1 font-semibold text-muted-foreground">
                                            {nights} {nights === 1 ? "night" : "nights"}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[9px] font-bold uppercase text-muted-foreground">
                                            Guests
                                        </p>
                                        <p className="mt-1 font-semibold text-muted-foreground">
                                            {activeBooking.numberOfGuests}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </section>

                        <section className="rounded-[12px] border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="text-[16px] font-bold tracking-[-0.2px] text-foreground">
                                    Guest Information
                                </h2>
                                <span className="rounded-full bg-brand-subtle px-2 py-1 text-[9px] font-bold text-brand-accent-text">
                                    Rezerv Guest
                                </span>
                            </div>
                            <div className="mt-3 grid gap-4 border-b border-border pb-3 sm:grid-cols-2">
                                <div>
                                    <p className="text-[9px] font-bold uppercase text-muted-foreground">
                                        Primary guest
                                    </p>
                                    <p className="mt-1 text-[11px] font-semibold text-foreground">
                                        Guest
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[9px] font-bold uppercase text-muted-foreground">
                                        Hotel
                                    </p>
                                    <h3 className="mt-1 text-[11px] font-semibold text-foreground">
                                        {activeBooking.hotelName}
                                    </h3>
                                </div>
                            </div>
                            <div className="mt-3">
                                <p className="text-[9px] font-bold uppercase text-muted-foreground">
                                    Party size
                                </p>
                                <p className="mt-1 text-[11px] font-semibold text-muted-foreground">
                                    {activeBooking.numberOfGuests}{" "}
                                    {activeBooking.numberOfGuests === 1 ? "guest" : "guests"}
                                </p>
                            </div>
                        </section>

                        <section className="rounded-[12px] border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                            <h2 className="text-[16px] font-bold tracking-[-0.2px] text-foreground">
                                Front-Desk Notes &amp; Timeline
                            </h2>
                            <div className="mt-3 space-y-2">
                                <div className="border-b border-border pb-3">
                                    <p className="text-[10px] font-semibold text-muted-foreground">
                                        Booking created
                                    </p>
                                    <p className="mt-1 text-[9px] text-muted-foreground">
                                        Rezerv online reservation
                                    </p>
                                    <p className="mt-1 text-right text-[9px] text-muted-foreground">
                                        {formatDateTime(activeBooking.createdAt)}
                                    </p>
                                </div>
                                {notes.map((entry, index) => (
                                    <div
                                        key={`${entry}-${index}`}
                                        className="rounded-[8px] bg-background px-3 py-2 text-[10px] text-muted-foreground"
                                    >
                                        {entry}
                                    </div>
                                ))}
                            </div>
                            <div className="mt-3 flex gap-2">
                                <label className="min-w-0 flex-1">
                                    <span className="sr-only">Add an internal front-desk note</span>
                                    <input
                                        type="text"
                                        value={note}
                                        onChange={(event) => setNote(event.target.value)}
                                        onKeyDown={(event) => {
                                            if (event.key === "Enter") addNote();
                                        }}
                                        placeholder="Add an internal front-desk note..."
                                        className="h-9 w-full rounded-[8px] border border-border bg-background px-3 text-[10px] text-foreground outline-none placeholder:text-muted-foreground focus:border-brand-primary"
                                    />
                                </label>
                                <button
                                    type="button"
                                    onClick={addNote}
                                    disabled={!note.trim()}
                                    className="h-9 rounded-[8px] border border-border bg-card px-3 text-[10px] font-bold text-brand-accent-text hover:bg-brand-subtle disabled:opacity-50"
                                >
                                    Add Note
                                </button>
                            </div>
                        </section>
                    </div>

                    <aside className="space-y-4">
                        <section className="rounded-[12px] border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="text-[16px] font-bold tracking-[-0.2px] text-foreground">
                                    Payment &amp; Folio
                                </h2>
                                <span className="rounded-full bg-green-50 dark:bg-green-950 px-2 py-1 text-[9px] font-bold text-green-800 dark:text-green-200">
                                    {activeBooking.paymentStatus}
                                </span>
                            </div>
                            <div className="mt-3 space-y-2 border-b border-border pb-3 text-[10px]">
                                <div className="flex justify-between gap-3">
                                    <span className="text-muted-foreground">Room &amp; stay</span>
                                    <span className="font-semibold text-foreground">
                                        {nights} {nights === 1 ? "night" : "nights"}
                                    </span>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <span className="text-muted-foreground">Price per night</span>
                                    <span className="font-semibold text-foreground">
                                        {formatCurrency(activeBooking.pricePerNight)}
                                    </span>
                                </div>
                                {activeBooking.refundedAmount > 0 && (
                                    <div className="flex justify-between gap-3">
                                        <span className="text-muted-foreground">Refunded</span>
                                        <span className="font-semibold text-red-700 dark:text-red-200">
                                            -{formatCurrency(activeBooking.refundedAmount)}
                                        </span>
                                    </div>
                                )}
                            </div>
                            <div className="mt-3 flex items-end justify-between gap-3">
                                <div>
                                    <p className="text-[11px] font-bold text-foreground">
                                        Total Paid
                                    </p>
                                    <p className="mt-1 text-[9px] text-muted-foreground">
                                        {activeBooking.paymentStatus}
                                    </p>
                                </div>
                                <p className="text-[17px] font-bold tracking-[-0.3px] text-foreground">
                                    {formatCurrency(activeBooking.totalPrice)}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={downloadFolio}
                                className="mt-4 inline-flex h-9 w-full items-center justify-center gap-2 rounded-[8px] border border-border bg-card text-[10px] font-bold text-muted-foreground hover:bg-background"
                            >
                                <Download size={13} aria-hidden="true" />
                                Download Guest Folio
                            </button>
                        </section>

                        <section className="rounded-[12px] border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                            <h2 className="text-[16px] font-bold tracking-[-0.2px] text-foreground">
                                Guest Communication
                            </h2>
                            <p className="mt-3 text-[10px] leading-5 text-muted-foreground">
                                Contact details are available through the guest account
                                and notification system.
                            </p>
                            <div className="mt-3 grid gap-2">
                                <button
                                    type="button"
                                    disabled
                                    className="inline-flex h-9 items-center justify-center gap-2 rounded-[8px] border border-border text-[10px] font-bold text-muted-foreground opacity-60"
                                >
                                    <Mail size={12} aria-hidden="true" />
                                    Send Check-in Instructions
                                </button>
                                <button
                                    type="button"
                                    disabled
                                    className="inline-flex h-9 items-center justify-center gap-2 rounded-[8px] border border-border text-[10px] font-bold text-muted-foreground opacity-60"
                                >
                                    <Phone size={12} aria-hidden="true" />
                                    Guest Phone
                                </button>
                            </div>
                        </section>
                    </aside>
                </div>
            </div>

            <ConfirmDialog
                open={showCancelDialog}
                title="Cancel this booking?"
                description="The booking will be cancelled and the guest will be notified."
                confirmLabel="Cancel booking"
                tone="danger"
                onCancel={() => setShowCancelDialog(false)}
                onConfirm={() => void handleCancel()}
            />
        </div>
    );
}
