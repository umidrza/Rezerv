using System.Data;
using Microsoft.EntityFrameworkCore;
using Rezerv.Application.Interfaces;
using Rezerv.Application.DTOs.Dashboard;
using Rezerv.Application.Specifications;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;
using Rezerv.Infrastructure.Data;
using Npgsql;

namespace Rezerv.Infrastructure.Repositories;

public class BookingRepository : IBookingRepository
{
    private readonly ApplicationDbContext _context;

    public BookingRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<Booking?> GetByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        return await IncludeBookingDetails(_context.Bookings)
            .FirstOrDefaultAsync(b => b.Id == id, cancellationToken);
    }

    public async Task AddIfAvailableAsync(
        Booking booking,
        CancellationToken cancellationToken = default)
    {
        try
        {
            await using var transaction = await _context.Database
                .BeginTransactionAsync(
                    IsolationLevel.Serializable,
                    cancellationToken);

            var room = await _context.Rooms
                .AsNoTracking()
                .Where(candidate => candidate.Id == booking.RoomId)
                .Select(candidate => new
                {
                    candidate.RoomTypeId,
                    candidate.IsActive
                })
                .FirstOrDefaultAsync(cancellationToken);

            var hasConflictingBooking = await BookingAvailabilitySpecification
                .BlockingOverlaps(
                    _context.Bookings,
                    booking.CheckIn,
                    booking.CheckOut)
                .AnyAsync(
                    b => b.RoomId == booking.RoomId,
                    cancellationToken);

            var inventoryAllowsBooking = room is not null &&
                await RoomTypeAvailabilityLimit.AllowsBookingAsync(
                    _context,
                    room.RoomTypeId,
                    booking.CheckIn,
                    booking.CheckOut,
                    cancellationToken);

            if (room is null ||
                !room.IsActive ||
                hasConflictingBooking ||
                !inventoryAllowsBooking)
            {
                throw new InvalidOperationException(
                    "Room is no longer available for these dates.");
            }

            await _context.Bookings.AddAsync(booking, cancellationToken);
            await _context.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }
        catch (PostgresException ex) when (IsSerializationFailure(ex))
        {
            throw CreateAvailabilityConflictException(ex);
        }
        catch (DbUpdateException ex) when (IsSerializationFailure(ex))
        {
            throw CreateAvailabilityConflictException(ex);
        }
        catch (PostgresException ex) when (
            ex.SqlState == PostgresErrorCodes.ExclusionViolation)
        {
            throw CreateAvailabilityConflictException(ex);
        }
        catch (DbUpdateException ex) when (
            ex.InnerException is PostgresException
            {
                SqlState: PostgresErrorCodes.ExclusionViolation
            })
        {
            throw CreateAvailabilityConflictException(ex);
        }
    }

    public async Task UpdateAsync(
        Booking booking,
        CancellationToken cancellationToken = default)
    {
        _context.Bookings.Update(booking);
        await _context.SaveChangesAsync(cancellationToken);
    }

    public async Task<List<Booking>> GetByHotelIdAsync(
        Guid hotelId,
        CancellationToken cancellationToken = default)
    {
        return await IncludeBookingDetails(_context.Bookings)
            .AsNoTracking()
            .Where(b => b.HotelId == hotelId)
            .OrderByDescending(b => b.CreatedAt)
            .ToListAsync(cancellationToken);
    }

    public async Task<List<Booking>> GetByUserIdAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        return await IncludeBookingDetails(_context.Bookings)
            .AsNoTracking()
            .Where(b => b.UserId == userId)
            .OrderByDescending(b => b.CreatedAt)
            .ToListAsync(cancellationToken);
    }

    public async Task<bool> HasCompletedApprovedBookingAsync(
        Guid userId,
        Guid hotelId,
        DateTime checkOutBeforeOrAt,
        CancellationToken cancellationToken = default)
    {
        return await _context.Bookings.AnyAsync(
            booking =>
                booking.UserId == userId &&
                booking.HotelId == hotelId &&
                booking.Status == BookingStatus.Completed &&
                booking.CheckOut <= checkOutBeforeOrAt,
            cancellationToken);
    }

    public async Task<int> CompleteExpiredApprovedBookingsAsync(
        DateTime now,
        CancellationToken cancellationToken = default)
    {
        var eligible = await _context.Bookings
            .Where(booking =>
                booking.Status == BookingStatus.Approved &&
                booking.CheckOut <= now)
            .ToListAsync(cancellationToken);

        foreach (var booking in eligible)
            BookingStateTransitions.EnsureTransition(
                booking.Status,
                BookingStatus.Completed);

        return await _context.Bookings
            .Where(booking =>
                booking.Status == BookingStatus.Approved &&
                booking.CheckOut <= now)
            .ExecuteUpdateAsync(
                setters => setters.SetProperty(
                    booking => booking.Status,
                    BookingStatus.Completed),
                cancellationToken);
    }

    public Task<int> ExpireUnpaidSubmittedBookingsAsync(
        DateTime expirationCutoff,
        CancellationToken cancellationToken = default)
    {
        return ExpireUnpaidBookingsAndAttemptsAsync(expirationCutoff, cancellationToken);
    }

    private async Task<int> ExpireUnpaidBookingsAndAttemptsAsync(
        DateTime expirationCutoff,
        CancellationToken cancellationToken)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync(
            IsolationLevel.ReadCommitted,
            cancellationToken);
        var expiredIds = await _context.Bookings
            .Where(booking =>
                booking.Status == BookingStatus.Submitted &&
                booking.PaymentStatus != PaymentStatus.Paid &&
                booking.PaymentStatus != PaymentStatus.Refunded &&
                booking.PaymentStatus != PaymentStatus.PartiallyRefunded &&
                booking.CreatedAt <= expirationCutoff &&
                !_context.PaymentAttempts.Any(attempt =>
                    attempt.BookingId == booking.Id &&
                    attempt.Status == PaymentAttemptStatus.Succeeded))
            .Select(booking => booking.Id)
            .ToListAsync(cancellationToken);
        var count = await _context.Bookings
            .Where(booking => expiredIds.Contains(booking.Id) &&
                booking.Status == BookingStatus.Submitted &&
                booking.PaymentStatus != PaymentStatus.Paid &&
                booking.PaymentStatus != PaymentStatus.Refunded &&
                booking.PaymentStatus != PaymentStatus.PartiallyRefunded &&
                !_context.PaymentAttempts.Any(attempt =>
                    attempt.BookingId == booking.Id &&
                    attempt.Status == PaymentAttemptStatus.Succeeded))
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(booking => booking.Status, BookingStatus.Cancelled)
                    .SetProperty(booking => booking.PaymentStatus, PaymentStatus.Failed),
                cancellationToken);

        if (expiredIds.Count > 0)
        {
            await _context.PaymentAttempts
                .Where(attempt => expiredIds.Contains(attempt.BookingId) &&
                    attempt.Booking.Status == BookingStatus.Cancelled &&
                    attempt.Booking.PaymentStatus == PaymentStatus.Failed &&
                    (attempt.Status == PaymentAttemptStatus.Pending ||
                     attempt.Status == PaymentAttemptStatus.Ready))
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(attempt => attempt.Status, PaymentAttemptStatus.Expired)
                    .SetProperty(attempt => attempt.UpdatedAt, DateTime.UtcNow)
                    .SetProperty(attempt => attempt.Version, attempt => attempt.Version + 1),
                    cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);
        return count;
    }

    public async Task<bool> IsRoomBookedAsync(
        Guid roomId,
        DateTime checkIn,
        DateTime checkOut,
        CancellationToken cancellationToken = default)
    {
        return await BookingAvailabilitySpecification
            .BlockingOverlaps(_context.Bookings, checkIn, checkOut)
            .AnyAsync(b => b.RoomId == roomId, cancellationToken);
    }

    public async Task<bool> ApproveAsync(
        Guid bookingId,
        CancellationToken cancellationToken = default)
    {
        try
        {
            await using var transaction = await _context.Database
                .BeginTransactionAsync(
                    IsolationLevel.Serializable,
                    cancellationToken);

            var booking = await _context.Bookings
                .FirstOrDefaultAsync(b => b.Id == bookingId, cancellationToken);

            if (booking == null)
                return false;

            await _context.Entry(booking).ReloadAsync(cancellationToken);

            if (booking.Status != BookingStatus.Submitted)
                return false;

            if (booking.PaymentStatus != PaymentStatus.Paid)
                return false;

            BookingStateTransitions.EnsureTransition(
                booking.Status,
                BookingStatus.Approved);

            var roomIsActive = await _context.Rooms
                .AnyAsync(
                    r => r.Id == booking.RoomId && r.IsActive,
                    cancellationToken);

            var hasConflictingBooking = await BookingAvailabilitySpecification
                .BlockingOverlaps(
                    _context.Bookings,
                    booking.CheckIn,
                    booking.CheckOut)
                .AnyAsync(
                    b => b.Id != bookingId && b.RoomId == booking.RoomId,
                    cancellationToken);

            if (!roomIsActive || hasConflictingBooking)
            {
                throw new InvalidOperationException(
                    "Room is no longer available for this booking.");
            }

            booking.Status = BookingStatus.Approved;

            await _context.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            return true;
        }
        catch (PostgresException ex) when (IsSerializationFailure(ex))
        {
            throw CreateAvailabilityConflictException(ex);
        }
        catch (DbUpdateException ex) when (IsSerializationFailure(ex))
        {
            throw CreateAvailabilityConflictException(ex);
        }
        catch (PostgresException ex) when (
            ex.SqlState == PostgresErrorCodes.ExclusionViolation)
        {
            throw CreateAvailabilityConflictException(ex);
        }
        catch (DbUpdateException ex) when (
            ex.InnerException is PostgresException
            {
                SqlState: PostgresErrorCodes.ExclusionViolation
            })
        {
            throw CreateAvailabilityConflictException(ex);
        }
    }

    public async Task<int> CountAsync(
        BookingStatus? status = null,
        CancellationToken cancellationToken = default)
    {
        return await BuildQuery(status).CountAsync(cancellationToken);
    }

    public async Task<int> CountByUserIdAsync(
        Guid userId,
        BookingStatus? status = null,
        CancellationToken cancellationToken = default)
    {
        return await BuildUserQuery(userId, status)
            .CountAsync(cancellationToken);
    }

    public async Task<int> CountByManagerIdAsync(
        Guid managerId,
        BookingStatus? status = null,
        CancellationToken cancellationToken = default)
    {
        return await BuildManagerQuery(managerId, status)
            .CountAsync(cancellationToken);
    }

    public async Task<List<Booking>> GetRecentAsync(
        int count,
        CancellationToken cancellationToken = default)
    {
        return await IncludeBookingDetails(BuildQuery())
            .OrderByDescending(b => b.CreatedAt)
            .Take(count)
            .ToListAsync(cancellationToken);
    }

    public async Task<List<Booking>> GetRecentByUserIdAsync(
        Guid userId,
        int count,
        CancellationToken cancellationToken = default)
    {
        return await IncludeBookingDetails(BuildUserQuery(userId))
            .OrderByDescending(b => b.CreatedAt)
            .Take(count)
            .ToListAsync(cancellationToken);
    }

    public async Task<List<Booking>> GetRecentByManagerIdAsync(
        Guid managerId,
        int count,
        CancellationToken cancellationToken = default)
    {
        return await IncludeBookingDetails(BuildManagerQuery(managerId))
            .OrderByDescending(b => b.CreatedAt)
            .Take(count)
            .ToListAsync(cancellationToken);
    }

    public Task<BookingDashboardCounts> GetDashboardCountsAsync(
        CancellationToken cancellationToken = default)
    {
        return GetCountsAsync(BuildQuery(), cancellationToken);
    }

    public Task<BookingDashboardCounts> GetDashboardCountsByUserIdAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        return GetCountsAsync(BuildUserQuery(userId), cancellationToken);
    }

    public Task<BookingDashboardCounts> GetDashboardCountsByManagerIdAsync(
        Guid managerId,
        CancellationToken cancellationToken = default)
    {
        return GetCountsAsync(BuildManagerQuery(managerId), cancellationToken);
    }

    private static async Task<BookingDashboardCounts> GetCountsAsync(
        IQueryable<Booking> query,
        CancellationToken cancellationToken)
    {
        return await query
            .GroupBy(_ => 1)
            .Select(group => new BookingDashboardCounts(
                group.Count(),
                group.Count(booking =>
                    booking.Status == BookingStatus.Submitted),
                group.Count(booking =>
                    booking.Status == BookingStatus.Approved)))
            .SingleOrDefaultAsync(cancellationToken)
            ?? new BookingDashboardCounts(0, 0, 0);
    }

    private IQueryable<Booking> BuildQuery(BookingStatus? status = null)
    {
        var query = _context.Bookings.AsQueryable();

        if (status.HasValue)
            query = query.Where(b => b.Status == status.Value);

        return query;
    }

    private IQueryable<Booking> BuildManagerQuery(
        Guid managerId,
        BookingStatus? status = null)
    {
        var query = BuildQuery(status)
            .Where(b => b.Hotel.HotelManagers
                .Any(hm => hm.UserId == managerId));

        return query;
    }

    private IQueryable<Booking> BuildUserQuery(
        Guid userId,
        BookingStatus? status = null)
    {
        return BuildQuery(status)
            .Where(b => b.UserId == userId);
    }

    private static IQueryable<Booking> IncludeBookingDetails(
        IQueryable<Booking> query)
    {
        return query
            .Include(b => b.Hotel)
            .Include(b => b.Room)
                .ThenInclude(r => r.RoomType);
    }

    private static bool IsSerializationFailure(Exception exception)
    {
        return exception.GetBaseException() is PostgresException postgresException &&
               postgresException.SqlState == PostgresErrorCodes.SerializationFailure;
    }

    private static InvalidOperationException CreateAvailabilityConflictException(
        Exception exception)
    {
        return new InvalidOperationException(
            "Room availability changed during the operation. Please try again.",
            exception);
    }

}
