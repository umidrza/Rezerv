using Rezerv.Domain.Enums;

namespace Rezerv.Tests;

public sealed class BookingPaymentStateTransitionTests
{
    [Theory]
    [InlineData(BookingStatus.Submitted, BookingStatus.Approved, true)]
    [InlineData(BookingStatus.Submitted, BookingStatus.Cancelled, true)]
    [InlineData(BookingStatus.Approved, BookingStatus.Completed, true)]
    [InlineData(BookingStatus.Approved, BookingStatus.Submitted, false)]
    [InlineData(BookingStatus.Completed, BookingStatus.Cancelled, false)]
    [InlineData(BookingStatus.Rejected, BookingStatus.Approved, false)]
    public void BookingTransitions_AreRestricted(
        BookingStatus from,
        BookingStatus to,
        bool allowed)
    {
        Assert.Equal(allowed, BookingStateTransitions.CanTransition(from, to));
    }

    [Theory]
    [InlineData(PaymentStatus.Pending, PaymentStatus.Processing, true)]
    [InlineData(PaymentStatus.Processing, PaymentStatus.Paid, true)]
    [InlineData(PaymentStatus.Paid, PaymentStatus.Refunded, true)]
    [InlineData(PaymentStatus.Paid, PaymentStatus.Processing, false)]
    [InlineData(PaymentStatus.Refunded, PaymentStatus.Paid, false)]
    public void PaymentTransitions_AreRestricted(
        PaymentStatus from,
        PaymentStatus to,
        bool allowed)
    {
        Assert.Equal(allowed, PaymentStateTransitions.CanTransition(from, to));
    }

    [Theory]
    [InlineData(BookingStatus.Submitted, PaymentStatus.Paid, true)]
    [InlineData(BookingStatus.Approved, PaymentStatus.Paid, true)]
    [InlineData(BookingStatus.Approved, PaymentStatus.Processing, true)]
    [InlineData(BookingStatus.Completed, PaymentStatus.Pending, false)]
    [InlineData(BookingStatus.Approved, PaymentStatus.Pending, false)]
    public void BookingPaymentCombinations_AreRestricted(
        BookingStatus bookingStatus,
        PaymentStatus paymentStatus,
        bool valid)
    {
        Assert.Equal(
            valid,
            PaymentStateTransitions.IsValidCombination(
                bookingStatus,
                paymentStatus));
    }
}
