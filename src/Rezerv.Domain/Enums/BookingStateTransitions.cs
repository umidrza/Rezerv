namespace Rezerv.Domain.Enums;

public static class BookingStateTransitions
{
    public static bool CanTransition(BookingStatus from, BookingStatus to) =>
        (from, to) switch
        {
            (BookingStatus.Draft, BookingStatus.Submitted) => true,
            (BookingStatus.Draft, BookingStatus.Cancelled) => true,
            (BookingStatus.Submitted, BookingStatus.Approved) => true,
            (BookingStatus.Submitted, BookingStatus.Rejected) => true,
            (BookingStatus.Submitted, BookingStatus.Cancelled) => true,
            (BookingStatus.Approved, BookingStatus.Cancelled) => true,
            (BookingStatus.Approved, BookingStatus.Completed) => true,
            _ => false
        };

    public static void EnsureTransition(BookingStatus from, BookingStatus to)
    {
        if (!CanTransition(from, to))
            throw new InvalidOperationException(
                $"Booking cannot transition from {from} to {to}.");
    }
}
