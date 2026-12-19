using Microsoft.EntityFrameworkCore;
using Rezerv.Application.Interfaces;
using Rezerv.Domain.Entities;
using Rezerv.Infrastructure.Data;

namespace Rezerv.Infrastructure.Repositories;

public class RoomImageRepository : IRoomImageRepository
{
    private readonly ApplicationDbContext _context;

    public RoomImageRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public Task<RoomImage?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
        _context.RoomImages.FirstOrDefaultAsync(image => image.Id == id, cancellationToken);

    public Task<List<RoomImage>> GetByRoomIdAsync(Guid roomId, CancellationToken cancellationToken = default) =>
        _context.RoomImages.Where(image => image.RoomId == roomId)
            .OrderBy(image => image.DisplayOrder)
            .ThenBy(image => image.CreatedAt)
            .ToListAsync(cancellationToken);

    public async Task AddAsync(RoomImage image, CancellationToken cancellationToken = default)
    {
        await _context.RoomImages.AddAsync(image, cancellationToken);
        await _context.SaveChangesAsync(cancellationToken);
    }

    public async Task UpdateRangeAsync(List<RoomImage> images, CancellationToken cancellationToken = default)
    {
        _context.RoomImages.UpdateRange(images);
        await _context.SaveChangesAsync(cancellationToken);
    }

    public async Task DeleteAsync(RoomImage image, CancellationToken cancellationToken = default)
    {
        _context.RoomImages.Remove(image);
        await _context.SaveChangesAsync(cancellationToken);
    }
}
