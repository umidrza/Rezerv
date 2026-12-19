using Rezerv.Application.DTOs.Room;

namespace Rezerv.Application.Interfaces;

public interface IRoomImageService
{
    Task<RoomImageDto> AddImageAsync(CreateRoomImageDto dto, Guid userId, bool isAdmin, CancellationToken cancellationToken = default);
    Task<List<RoomImageDto>> GetImagesAsync(Guid roomId, CancellationToken cancellationToken = default);
    Task SetPrimaryAsync(Guid roomId, Guid imageId, Guid userId, bool isAdmin, CancellationToken cancellationToken = default);
    Task ReorderAsync(Guid roomId, ReorderRoomImagesDto dto, Guid userId, bool isAdmin, CancellationToken cancellationToken = default);
    Task DeleteAsync(Guid roomId, Guid imageId, Guid userId, bool isAdmin, CancellationToken cancellationToken = default);
}
