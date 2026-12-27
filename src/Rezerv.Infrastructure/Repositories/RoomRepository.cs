using Microsoft.EntityFrameworkCore;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Specifications;
using Rezerv.Domain.Entities;
using Rezerv.Infrastructure.Data;

namespace Rezerv.Infrastructure.Repositories;

public class RoomRepository : IRoomRepository
{
    private readonly ApplicationDbContext _context;

    public RoomRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<Room?> GetByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        return await _context.Rooms
            .Include(r => r.RoomType)
                .ThenInclude(rt => rt.Hotel)
            .FirstOrDefaultAsync(r => r.Id == id, cancellationToken);
    }

    public async Task<bool> IsRoomAvailableAsync(
        Guid roomId,
        DateTime checkIn,
        DateTime checkOut,
        CancellationToken cancellationToken = default)
    {
        var room = await _context.Rooms
            .AsNoTracking()
            .Where(candidate => candidate.Id == roomId)
            .Select(candidate => new
            {
                candidate.RoomTypeId,
                candidate.IsActive
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (room is null || !room.IsActive)
            return false;

        var hasBlockingBooking = await BookingAvailabilitySpecification
            .BlockingOverlaps(_context.Bookings, checkIn, checkOut)
            .AnyAsync(b => b.RoomId == roomId, cancellationToken);

        return !hasBlockingBooking &&
            await RoomTypeAvailabilityLimit.AllowsBookingAsync(
                _context,
                room.RoomTypeId,
                checkIn,
                checkOut,
                cancellationToken);
    }
}