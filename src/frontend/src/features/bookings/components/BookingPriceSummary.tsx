
import { formatCurrency, PAYMENT_CURRENCY } from "../../../shared/lib/formatCurrency";

interface BookingPriceSummaryProps {
  pricePerNight?: number;
  totalPrice: number;
  currency?: string;
}

export default function BookingPriceSummary({
  pricePerNight,
  totalPrice,
  currency = PAYMENT_CURRENCY,
}: BookingPriceSummaryProps) {
  return (
    <div className="space-y-4">
      {pricePerNight !== undefined && (
        <div className="flex justify-between gap-4">
          <span className="text-muted-foreground">Price per night</span>
          <span className="font-medium">
            {formatCurrency(pricePerNight, currency)}
          </span>
        </div>
      )}

      <div className="flex justify-between gap-4 border-t border-border pt-4">
        <span className="font-semibold text-foreground">
          Total price
        </span>

        <span className="text-xl font-bold text-brand-accent-text">
          {formatCurrency(totalPrice, currency)}
        </span>
      </div>
    </div>
  );
}
