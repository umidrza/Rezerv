using Rezerv.Domain.Entities;

namespace Rezerv.Application.Interfaces;

public interface IRoomTypeRepository
{
    Task<RoomType?> GetByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default);
    Task<RoomType?> GetByIdWithInventoryAsync(
        Guid id,
        CancellationToken cancellationToken = default);
    Task<List<RoomType>> GetByHotelIdAsync(
        Guid hotelId,
        CancellationToken cancellationToken = default);
    Task<List<RoomType>> GetByHotelIdWithInventoryAsync(
        Guid hotelId,
        CancellationToken cancellationToken = default);
    Task<List<string>> GetRoomNumbersByHotelIdAsync(
        Guid hotelId,
        CancellationToken cancellationToken = default);
    Task AddAsync(
        RoomType roomType,
        CancellationToken cancellationToken = default);
    Task UpdateAsync(
        RoomType roomType,
        CancellationToken cancellationToken = default);
}