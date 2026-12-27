using System.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Specifications;
using Rezerv.Domain.Entities;
using Rezerv.Infrastructure.Data;

namespace Rezerv.Infrastructure.Repositories;

public sealed class RoomTypeAvailabilityRepository : IRoomTypeAvailabilityRepository
{
    private readonly ApplicationDbContext _context;

    public RoomTypeAvailabilityRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public Task<int> GetActiveRoomCountAsync(
        Guid roomTypeId,
        CancellationToken cancellationToken = default)
    {
        return _context.Rooms
            .AsNoTracking()
            .CountAsync(
                room => room.RoomTypeId == roomTypeId && room.IsActive,
                cancellationToken);
    }

    public async Task<List<RoomTypeAvailabilityReservation>> GetBlockingReservationsAsync(
        Guid roomTypeId,
        DateOnly fromDate,
        DateOnly toDateExclusive,
        CancellationToken cancellationToken = default)
    {
        var from = AsUtcDateTime(fromDate);
        var to = AsUtcDateTime(toDateExclusive);

        return await BookingAvailabilitySpecification
            .BlockingOverlaps(_context.Bookings, from, to)
            .Where(booking => booking.Room.RoomTypeId == roomTypeId)
            .Select(booking => new RoomTypeAvailabilityReservation(
                booking.CheckIn,
                booking.CheckOut))
            .AsNoTracking()
            .ToListAsync(cancellationToken);
    }

    public async Task<List<RoomTypeAvailabilityOverride>> GetOverridesAsync(
        Guid roomTypeId,
        DateOnly fromDate,
        DateOnly toDateExclusive,
        CancellationToken cancellationToken = default)
    {
        return await _context.RoomTypeAvailabilityOverrides
            .AsNoTracking()
            .Where(availability =>
                availability.RoomTypeId == roomTypeId &&
                availability.Date >= fromDate &&
                availability.Date < toDateExclusive)
            .ToListAsync(cancellationToken);
    }

    public Task<bool> SetAvailableInventoryAsync(
        Guid roomTypeId,
        DateOnly date,
        int availableInventory,
        CancellationToken cancellationToken = default)
    {
        return SaveOverrideAsync(
            roomTypeId,
            date,
            availableInventory,
            isBlocked: false,
            cancellationToken);
    }

    public Task<bool> BlockRemainingUnitsAsync(
        Guid roomTypeId,
        DateOnly date,
        CancellationToken cancellationToken = default)
    {
        return SaveOverrideAsync(
            roomTypeId,
            date,
            availableInventory: 0,
            isBlocked: true,
            cancellationToken);
    }

    private async Task<bool> SaveOverrideAsync(
        Guid roomTypeId,
        DateOnly date,
        int availableInventory,
        bool isBlocked,
        CancellationToken cancellationToken)
    {
        try
        {
            await using var transaction = await _context.Database
                .BeginTransactionAsync(
                    IsolationLevel.Serializable,
                    cancellationToken);

            var roomTypeExists = await _context.RoomTypes
                .AnyAsync(roomType => roomType.Id == roomTypeId, cancellationToken);
            if (!roomTypeExists)
                return false;

            var activeRoomCount = await GetActiveRoomCountAsync(
                roomTypeId,
                cancellationToken);
            var reservedCount = await GetReservedCountAsync(
                roomTypeId,
                date,
                cancellationToken);

            if (!isBlocked &&
                availableInventory > Math.Max(0, activeRoomCount - reservedCount))
            {
                return false;
            }

            var availability = await _context.RoomTypeAvailabilityOverrides
                .SingleOrDefaultAsync(
                    item => item.RoomTypeId == roomTypeId && item.Date == date,
                    cancellationToken);

            if (availability is null)
            {
                availability = new RoomTypeAvailabilityOverride
                {
                    RoomTypeId = roomTypeId,
                    Date = date
                };
                await _context.RoomTypeAvailabilityOverrides.AddAsync(
                    availability,
                    cancellationToken);
            }

            availability.InventoryLimit = isBlocked
                ? reservedCount
                : reservedCount + availableInventory;
            availability.IsBlocked = isBlocked;
            availability.UpdatedAt = DateTimeOffset.UtcNow;

            await _context.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return true;
        }
        catch (PostgresException exception) when (
            exception.SqlState is PostgresErrorCodes.SerializationFailure or
                PostgresErrorCodes.UniqueViolation)
        {
            throw CreateConcurrentUpdateException(exception);
        }
        catch (DbUpdateException exception) when (
            exception.InnerException is PostgresException
            {
                SqlState: PostgresErrorCodes.SerializationFailure or
                    PostgresErrorCodes.UniqueViolation
            })
        {
            throw CreateConcurrentUpdateException(exception);
        }
    }

    private async Task<int> GetReservedCountAsync(
        Guid roomTypeId,
        DateOnly date,
        CancellationToken cancellationToken)
    {
        var dayStart = AsUtcDateTime(date);
        var dayEnd = AsUtcDateTime(date.AddDays(1));

        return await BookingAvailabilitySpecification
            .BlockingOverlaps(_context.Bookings, dayStart, dayEnd)
            .CountAsync(
                booking => booking.Room.RoomTypeId == roomTypeId,
                cancellationToken);
    }

    private static DateTime AsUtcDateTime(DateOnly date)
    {
        return DateTime.SpecifyKind(
            date.ToDateTime(TimeOnly.MinValue),
            DateTimeKind.Utc);
    }

    private static InvalidOperationException CreateConcurrentUpdateException(
        Exception innerException)
    {
        return new InvalidOperationException(
            "Availability changed while reservations were updating. Reload and retry.",
            innerException);
    }
}
