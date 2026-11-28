using System.Linq.Expressions;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;

namespace Rezerv.Application.Specifications;

public static class BookingAvailabilitySpecification
{
    private static readonly BookingStatus[] BlockingStatuses =
    [
        BookingStatus.Submitted,
        BookingStatus.Approved
    ];

    public static Expression<Func<Booking, bool>> BlockingOverlap(
        DateTime? checkIn,
        DateTime? checkOut)
    {
        return booking =>
            BlockingStatuses.Contains(booking.Status) &&
            checkIn.HasValue &&
            checkOut.HasValue &&
            booking.CheckIn < checkOut.Value &&
            booking.CheckOut > checkIn.Value;
    }

    public static IQueryable<Booking> BlockingOverlaps(
        IQueryable<Booking> bookings,
        DateTime checkIn,
        DateTime checkOut)
    {
        return bookings.Where(BlockingOverlap(checkIn, checkOut));
    }
}
