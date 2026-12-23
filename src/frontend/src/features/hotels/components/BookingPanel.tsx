
import DatePicker from "../../../components/DatePicker";
import ErrorMessage from "../../../components/ErrorMessage";
import FormField from "../../../components/FormField";
import FormInput from "../../../components/FormInput";
import SuccessMessage from "../../../components/SuccessMessage";

interface BookingPanelProps {
    checkIn: string;
    setCheckIn: (value: string) => void;
    checkOut: string;
    setCheckOut: (value: string) => void;
    numberOfGuests: number;
    setNumberOfGuests: (value: number) => void;
    availabilityLoading: boolean;
    availabilityConfirmed: boolean;
    availabilityMessage: string;
    bookingLoading: boolean;
    error: string;
    onCheckAvailability: () => void;
    onRequestBooking: () => void;
}

export default function BookingPanel({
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
    error,
    onCheckAvailability,
    onRequestBooking,
}: BookingPanelProps) {
    function handleCheckInChange(value: string) {
        setCheckIn(value);

        if (checkOut && checkOut <= value) {
            setCheckOut("");
        }
    }

    return (
        <aside className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:sticky lg:top-24">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-orange-700">Your stay</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-950">
                Request a booking
            </h2>

            <div className="mt-5 space-y-4">
                <FormField
                    label="Check-in"
                    htmlFor="booking-check-in"
                    labelClassName="mb-2 block text-sm font-medium text-slate-700"
                >
                    <DatePicker
                        id="booking-check-in"
                        ariaLabelledBy="booking-check-in-label"
                        value={checkIn}
                        onChange={handleCheckInChange}
                        placeholder="Select check-in date"
                    />
                </FormField>

                <FormField
                    label="Check-out"
                    htmlFor="booking-check-out"
                    labelClassName="mb-2 block text-sm font-medium text-slate-700"
                >
                    <DatePicker
                        id="booking-check-out"
                        ariaLabelledBy="booking-check-out-label"
                        value={checkOut}
                        onChange={setCheckOut}
                        placeholder="Select check-out date"
                        minDate={
                            checkIn
                                ? new Date(`${checkIn}T00:00:00`)
                                : undefined
                        }
                    />
                </FormField>

                <FormField
                    label="Guests"
                    htmlFor="booking-guests"
                    labelClassName="mb-2 block text-sm font-medium text-slate-700"
                >
                    <FormInput
                        id="booking-guests"
                        type="number"
                        min="1"
                        value={numberOfGuests}
                        onChange={(event) =>
                            setNumberOfGuests(
                                Math.max(1, Number(event.target.value))
                            )
                        }
                        className="field-control"
                    />
                </FormField>

                <button
                    type="button"
                    onClick={onCheckAvailability}
                    disabled={availabilityLoading}
                    className="w-full rounded-lg border border-orange-200 bg-orange-50 px-4 py-3 font-semibold text-orange-800 transition hover:bg-orange-100 disabled:opacity-50"
                >
                    {availabilityLoading
                        ? "Checking..."
                        : "Check availability"}
                </button>

                {availabilityMessage &&
                    (availabilityConfirmed ? (
                        <SuccessMessage
                            message={availabilityMessage}
                            className="text-sm text-green-600"
                        />
                    ) : (
                        <ErrorMessage
                            message={availabilityMessage}
                            className="text-sm text-red-600"
                        />
                    ))}

                {error && (
                    <ErrorMessage
                        message={error}
                        className="text-sm text-red-600"
                    />
                )}

                <button
                    type="button"
                    onClick={onRequestBooking}
                    disabled={bookingLoading}
                    className="w-full rounded-lg bg-orange-700 px-4 py-3 font-semibold text-white transition hover:bg-orange-800 disabled:opacity-50"
                >
                    {bookingLoading ? "Submitting..." : "Request booking"}
                </button>

                <p className="text-xs text-slate-500">
                    Your booking request will be submitted for hotel approval.
                </p>
            </div>
        </aside>
    );
}
