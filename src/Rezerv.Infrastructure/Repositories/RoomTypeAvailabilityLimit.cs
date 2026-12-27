using Microsoft.EntityFrameworkCore;
using Rezerv.Application.Specifications;
using Rezerv.Infrastructure.Data;

namespace Rezerv.Infrastructure.Repositories;

internal static class RoomTypeAvailabilityLimit
{
    public static async Task<bool> AllowsBookingAsync(
        ApplicationDbContext context,
        Guid roomTypeId,
        DateTime checkIn,
        DateTime checkOut,
        CancellationToken cancellationToken)
    {
        var firstDate = DateOnly.FromDateTime(checkIn);
        var endDate = DateOnly.FromDateTime(checkOut);
        var overrides = await context.RoomTypeAvailabilityOverrides
            .AsNoTracking()
            .Where(availability =>
                availability.RoomTypeId == roomTypeId &&
                availability.Date >= firstDate &&
                availability.Date < endDate)
            .ToListAsync(cancellationToken);

        if (overrides.Count == 0)
            return true;

        var reservations = await BookingAvailabilitySpecification
            .BlockingOverlaps(context.Bookings, checkIn, checkOut)
            .Where(booking => booking.Room.RoomTypeId == roomTypeId)
            .Select(booking => new
            {
                booking.CheckIn,
                booking.CheckOut
            })
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        foreach (var availability in overrides)
        {
            if (availability.IsBlocked)
                return false;

            var reservedCount = reservations.Count(reservation =>
                DateOnly.FromDateTime(reservation.CheckIn) <= availability.Date &&
                DateOnly.FromDateTime(reservation.CheckOut) > availability.Date);
            if (reservedCount >= availability.InventoryLimit)
                return false;
        }

        return true;
    }
}
