using Rezerv.Application.DTOs.RoomType;

namespace Rezerv.Application.Interfaces;

public interface IRoomTypeAvailabilityService
{
    Task<RoomTypeAvailabilityCalendarDto?> GetCalendarAsync(
        Guid roomTypeId,
        int year,
        int month,
        Guid userId,
        bool isAdmin,
        CancellationToken cancellationToken = default);

    Task<RoomTypeAvailabilityDayDto?> SetAvailableInventoryAsync(
        Guid roomTypeId,
        UpdateRoomTypeAvailabilityRequest request,
        Guid userId,
        bool isAdmin,
        CancellationToken cancellationToken = default);

    Task<RoomTypeAvailabilityDayDto?> BlockRemainingUnitsAsync(
        Guid roomTypeId,
        BlockRoomTypeAvailabilityRequest request,
        Guid userId,
        bool isAdmin,
        CancellationToken cancellationToken = default);
}
