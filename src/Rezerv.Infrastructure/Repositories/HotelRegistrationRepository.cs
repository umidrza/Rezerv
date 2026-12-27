using Microsoft.EntityFrameworkCore;
using Rezerv.Application.Interfaces;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;
using Rezerv.Infrastructure.Data;

namespace Rezerv.Infrastructure.Repositories;

public sealed class HotelRegistrationRepository : IHotelRegistrationRepository
{
    private readonly ApplicationDbContext _context;

    public HotelRegistrationRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task AddAsync(
        HotelRegistration registration,
        CancellationToken cancellationToken = default)
    {
        await _context.HotelRegistrations.AddAsync(registration, cancellationToken);
        await _context.SaveChangesAsync(cancellationToken);
    }

    public Task<HotelRegistration?> GetByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default) =>
        _context.HotelRegistrations
            .FirstOrDefaultAsync(
                registration => registration.Id == id,
                cancellationToken);

    public Task<HotelRegistration?> GetByIdForManagerAsync(
        Guid id,
        Guid managerId,
        CancellationToken cancellationToken = default) =>
        _context.HotelRegistrations
            .FirstOrDefaultAsync(
                registration =>
                    registration.Id == id &&
                    registration.ManagerId == managerId,
                cancellationToken);

    public Task<List<HotelRegistration>> GetByManagerIdAsync(
        Guid managerId,
        CancellationToken cancellationToken = default) =>
        _context.HotelRegistrations
            .AsNoTracking()
            .Where(registration => registration.ManagerId == managerId)
            .OrderByDescending(registration => registration.UpdatedAt)
            .ToListAsync(cancellationToken);

    public Task<List<HotelRegistration>> GetPendingAsync(
        CancellationToken cancellationToken = default) =>
        _context.HotelRegistrations
            .AsNoTracking()
            .Where(registration =>
                registration.Status == HotelRegistrationStatus.PendingReview)
            .OrderBy(registration => registration.CreatedAt)
            .ToListAsync(cancellationToken);

    public async Task UpdateAsync(
        HotelRegistration registration,
        CancellationToken cancellationToken = default)
    {
        _context.HotelRegistrations.Update(registration);
        await _context.SaveChangesAsync(cancellationToken);
    }

    public async Task ApproveAsync(
        HotelRegistration registration,
        Hotel hotel,
        HotelManager manager,
        CancellationToken cancellationToken = default)
    {
        await using var transaction = await _context.Database
            .BeginTransactionAsync(cancellationToken);
        await _context.Hotels.AddAsync(hotel, cancellationToken);
        await _context.HotelManagers.AddAsync(manager, cancellationToken);
        await _context.SaveChangesAsync(cancellationToken);

        var primaryImage = hotel.Images.FirstOrDefault();
        if (primaryImage is not null)
        {
            hotel.PrimaryImage = primaryImage;
            hotel.PrimaryImageId = primaryImage.Id;
            await _context.SaveChangesAsync(cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);
    }
}
