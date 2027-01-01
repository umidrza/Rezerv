import { useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowLeft, CheckCircle2, LockKeyhole, MapPin } from "lucide-react";

import LoadingState from "../../../shared/components/LoadingState";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import { getErrorMessage } from "../../../shared/lib/getErrorMessage";
import { createPaymentCheckout } from "../api/bookingService";
import { useBookingDetails } from "../hooks/useBookingDetails";
import { calculateNights, formatBookingDate } from "../utils/bookingUtils";
import { formatCurrency } from "../../../shared/lib/formatCurrency";
import { hotelDetailsPath, routes } from "../../../shared/routing/routes";

export default function BookingCheckoutPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { booking, loading, error } = useBookingDetails(id);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!booking) return;

    setCheckoutLoading(true);
    setCheckoutError("");

    try {
      const origin = window.location.origin;
      const successQuery = new URLSearchParams({ payment: "success", bookingId: booking.id });
      const cancelQuery = new URLSearchParams({ payment: "cancelled", bookingId: booking.id });
      const checkout = await createPaymentCheckout(
        booking.id,
        `${origin}${routes.myBookings}?${successQuery}`,
        `${origin}${hotelDetailsPath(booking.hotelId)}?${cancelQuery}`,
      );
      window.location.assign(checkout.checkoutUrl);
    } catch (err) {
      setCheckoutError(
        getErrorMessage(err, "Failed to start payment checkout."),
      );
      setCheckoutLoading(false);
    }
  }

  if (loading) return <LoadingState message="Loading your reservation..." />;

  if (error || !booking) {
    return (
      <div className="min-h-screen bg-background px-4 py-16">
        <div className="mx-auto max-w-2xl">
          <ErrorMessage message={error || "Booking not found."} />
          <button type="button" onClick={() => navigate(-1)} className="mt-4 text-sm font-semibold text-brand-accent-text hover:underline">
            Go back
          </button>
        </div>
      </div>
    );
  }

  const nights = calculateNights(booking.checkIn, booking.checkOut);
  const roomTotal = booking.pricePerNight * nights;
  const additionalFees = Math.max(0, booking.totalPrice - roomTotal);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 pb-10 pt-5 sm:px-6">
        <Link
          to={hotelDetailsPath(booking.hotelId)}
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={13} /> Back to Hotel Details
        </Link>

        <h1 className="mt-4 text-[26px] font-bold leading-8 tracking-[-0.4px] sm:text-[28px]">
          Complete Your Reservation
        </h1>

        <form onSubmit={handleSubmit} className="mt-5 grid gap-4 md:grid-cols-[minmax(0,1.55fr)_minmax(280px,.85fr)]">
          <div className="space-y-4">
            <CheckoutSection number="1" title="Guest Information">
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField id="first-name" label="First name" placeholder="Elena" />
                <TextField id="last-name" label="Last name" placeholder="Rostova" />
                <TextField id="email" label="Email address" type="email" placeholder="elena.rostova@example.com" />
                <TextField id="phone" label="Phone number" type="tel" placeholder="+1 (415) 555-0184" />
                <label htmlFor="country" className="block text-[11px] font-medium text-muted-foreground">
                  Country / Region
                  <select id="country" className="field-control mt-1 h-10 text-[12px]">
                    <option>United States</option>
                    <option>United Kingdom</option>
                    <option>France</option>
                    <option>Italy</option>
                  </select>
                </label>
              </div>
              <TextField id="special-requests" label="Special requests (optional)" placeholder="High-floor, late check-in, or dietary preferences..." className="mt-3" />
            </CheckoutSection>

            <CheckoutSection number="2" title="Guest Details">
              <div>
                <div className="flex items-center justify-between rounded-[10px] bg-background px-3 py-3">
                  <div>
                    <p className="text-[11px] font-semibold text-foreground">Primary Guest</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">Elena Rostova (real guest details)</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-green-700 dark:text-green-300">
                    <CheckCircle2 size={12} /> Verified
                  </span>
                </div>
                <TextField id="additional-guest" label="Additional guest (full name)" placeholder="Marcus Klein" className="mt-3" />
              </div>
            </CheckoutSection>

            <CheckoutSection number="3" title="Payment Method" action={<span className="text-[10px] font-semibold text-green-700 dark:text-green-300">PCI-DSS Secure</span>}>
              <div>
                <TextField id="cardholder-name" label="Cardholder name" placeholder="Elena Rostova" />
                <TextField id="card-number" label="Card number" inputMode="numeric" placeholder="4532  9910  3311  8821" className="mt-3" />
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <TextField id="expiry" label="Expiration date" placeholder="09 / 29" />
                  <TextField id="cvv" label="CVV" inputMode="numeric" placeholder="482" />
                </div>
                <TextField id="billing-address" label="Billing address" placeholder="742 Market Street, San Francisco, CA 94103" className="mt-3" />
                <p className="mt-3 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <LockKeyhole size={11} /> Your payment details are encrypted. We never store your CVV code.
                </p>
              </div>
            </CheckoutSection>
          </div>

          <aside className="h-fit rounded-[16px] border border-border bg-card p-4 md:sticky md:top-5">
            <div className="flex gap-3">
              <img src="/images/hotel-exterior.png" alt={`Exterior of ${booking.hotelName}`} className="h-16 w-20 rounded-[10px] object-cover" />
              <div className="min-w-0">
                <p className="text-[13px] font-bold leading-4">{booking.hotelName}</p>
                <p className="mt-1 text-[10px] text-muted-foreground">{booking.roomTypeName}</p>
                <p className="mt-1 flex items-center gap-1 text-[9px] text-muted-foreground"><MapPin size={10} /> Room {booking.roomNumber}</p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-4 border-t border-border pt-4">
              <SummaryItem label="Check-in" value={formatBookingDate(booking.checkIn)} subvalue="From 3:00 PM" />
              <SummaryItem label="Check-out" value={formatBookingDate(booking.checkOut)} subvalue="Until 12:00 PM" />
              <SummaryItem label="Length of stay" value={`${nights} nights`} />
              <SummaryItem label="Guests" value={`${booking.numberOfGuests} Adults`} />
            </div>

            <div className="mt-4 space-y-2 border-t border-border pt-4 text-[11px]">
              <PriceRow label={`Room rate (${nights} nights)`} value={formatCurrency(roomTotal)} />
              {additionalFees > 0 && <PriceRow label="Taxes & resort fees" value={formatCurrency(additionalFees)} />}
              <div className="flex items-end justify-between pt-2">
                <span className="text-[16px] font-bold">Total Amount</span>
                <span className="text-[16px] font-bold">{formatCurrency(booking.totalPrice)}</span>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-[10px] bg-green-50 dark:bg-green-950 px-3 py-2.5 text-[9px] font-medium leading-4 text-foreground">
              <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-green-700 dark:text-green-300" />
              Free cancellation until May 11, 2026. Full refund guaranteed if plans change.
            </div>

            {checkoutError && <ErrorMessage message={checkoutError} className="mt-3 text-[11px] text-red-600 dark:text-red-300" />}
            <button type="submit" disabled={checkoutLoading} className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-brand-primary dark:text-brand-primary-foreground text-[12px] font-bold text-white transition hover:bg-brand-primary-dark disabled:opacity-50">
              <LockKeyhole size={13} /> {checkoutLoading ? "Opening checkout..." : `Confirm Booking & Pay ${formatCurrency(booking.totalPrice)}`}
            </button>
          </aside>
        </form>
      </main>

    </div>
  );
}

function CheckoutSection({ number, title, action, children }: { number: string; title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-[16px] border border-border bg-card p-4">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-[14px] font-bold">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-primary dark:text-brand-primary-foreground text-[11px] text-white">{number}</span>
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function TextField({ id, label, className = "", ...props }: { id: string; label: string; className?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label htmlFor={id} className={`block text-[11px] font-medium text-muted-foreground ${className}`}>
      {label}
      <input id={id} className="field-control mt-1 h-10 text-[12px]" {...props} />
    </label>
  );
}

function SummaryItem({ label, value, subvalue }: { label: string; value: string; subvalue?: string }) {
  return (
    <div>
      <p className="text-[10px] font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-[11px] font-bold">{value}</p>
      {subvalue && <p className="mt-0.5 text-[9px] text-muted-foreground">{subvalue}</p>}
    </div>
  );
}

function PriceRow({ label, value }: { label: string; value: string }) {
  return <p className="flex justify-between"><span>{label}</span><span className="font-medium">{value}</span></p>;
}
