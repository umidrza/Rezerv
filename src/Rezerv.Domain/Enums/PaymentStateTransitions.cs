namespace Rezerv.Domain.Enums;

/// <summary>
/// Payment transitions and valid booking/payment combinations.
/// Typical combinations are: Submitted/Pending, Submitted/Processing,
/// Submitted/Paid, Approved/Paid, Cancelled/Refunded, and Completed/Paid.
/// Cancelled/PartiallyRefunded and Approved/Refunded are also valid where
/// refund processing is in progress or has completed.
/// </summary>
public static class PaymentStateTransitions
{
    public static bool CanTransition(PaymentStatus from, PaymentStatus to) =>
        (from, to) switch
        {
            (PaymentStatus.Pending, PaymentStatus.Processing) => true,
            (PaymentStatus.Pending, PaymentStatus.Failed) => true,
            (PaymentStatus.Processing, PaymentStatus.Paid) => true,
            (PaymentStatus.Processing, PaymentStatus.Failed) => true,
            (PaymentStatus.Failed, PaymentStatus.Pending) => true,
            (PaymentStatus.Failed, PaymentStatus.Processing) => true,
            (PaymentStatus.Paid, PaymentStatus.Refunded) => true,
            (PaymentStatus.Paid, PaymentStatus.PartiallyRefunded) => true,
            (PaymentStatus.PartiallyRefunded, PaymentStatus.Refunded) => true,
            (PaymentStatus.PartiallyRefunded, PaymentStatus.PartiallyRefunded) => true,
            _ => false
        };

    public static void EnsureTransition(PaymentStatus from, PaymentStatus to)
    {
        if (!CanTransition(from, to))
            throw new InvalidOperationException(
                $"Payment cannot transition from {from} to {to}.");
    }

    public static bool IsValidCombination(
        BookingStatus bookingStatus,
        PaymentStatus paymentStatus) =>
        (bookingStatus, paymentStatus) switch
        {
            (BookingStatus.Draft, PaymentStatus.Pending) => true,
            (BookingStatus.Submitted, PaymentStatus.Pending) => true,
            (BookingStatus.Submitted, PaymentStatus.Processing) => true,
            (BookingStatus.Submitted, PaymentStatus.Paid) => true,
            (BookingStatus.Submitted, PaymentStatus.Failed) => true,
            (BookingStatus.Submitted, PaymentStatus.Refunded) => true,
            (BookingStatus.Submitted, PaymentStatus.PartiallyRefunded) => true,
            (BookingStatus.Approved, PaymentStatus.Paid) => true,
            (BookingStatus.Approved, PaymentStatus.Processing) => true,
            (BookingStatus.Approved, PaymentStatus.Failed) => true,
            (BookingStatus.Approved, PaymentStatus.Refunded) => true,
            (BookingStatus.Approved, PaymentStatus.PartiallyRefunded) => true,
            (BookingStatus.Rejected, PaymentStatus.Pending) => true,
            (BookingStatus.Rejected, PaymentStatus.Refunded) => true,
            (BookingStatus.Rejected, PaymentStatus.PartiallyRefunded) => true,
            (BookingStatus.Cancelled, PaymentStatus.Pending) => true,
            (BookingStatus.Cancelled, PaymentStatus.Failed) => true,
            (BookingStatus.Cancelled, PaymentStatus.Refunded) => true,
            (BookingStatus.Cancelled, PaymentStatus.PartiallyRefunded) => true,
            (BookingStatus.Completed, PaymentStatus.Paid) => true,
            (BookingStatus.Completed, PaymentStatus.Refunded) => true,
            (BookingStatus.Completed, PaymentStatus.PartiallyRefunded) => true,
            _ => false
        };
}
