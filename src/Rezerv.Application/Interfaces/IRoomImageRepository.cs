using Rezerv.Domain.Entities;

namespace Rezerv.Application.Interfaces;

public interface IRoomImageRepository
{
    Task<RoomImage?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<List<RoomImage>> GetByRoomIdAsync(Guid roomId, CancellationToken cancellationToken = default);
    Task AddAsync(RoomImage image, CancellationToken cancellationToken = default);
    Task UpdateRangeAsync(List<RoomImage> images, CancellationToken cancellationToken = default);
    Task DeleteAsync(RoomImage image, CancellationToken cancellationToken = default);
}
