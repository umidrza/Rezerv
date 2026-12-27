using Rezerv.Domain.Entities;

namespace Rezerv.Application.Interfaces;

public sealed record RoomTypeAvailabilityReservation(
    DateTime CheckIn,
    DateTime CheckOut);

public interface IRoomTypeAvailabilityRepository
{
    Task<int> GetActiveRoomCountAsync(
        Guid roomTypeId,
        CancellationToken cancellationToken = default);

    Task<List<RoomTypeAvailabilityReservation>> GetBlockingReservationsAsync(
        Guid roomTypeId,
        DateOnly fromDate,
        DateOnly toDateExclusive,
        CancellationToken cancellationToken = default);

    Task<List<RoomTypeAvailabilityOverride>> GetOverridesAsync(
        Guid roomTypeId,
        DateOnly fromDate,
        DateOnly toDateExclusive,
        CancellationToken cancellationToken = default);

    Task<bool> SetAvailableInventoryAsync(
        Guid roomTypeId,
        DateOnly date,
        int availableInventory,
        CancellationToken cancellationToken = default);

    Task<bool> BlockRemainingUnitsAsync(
        Guid roomTypeId,
        DateOnly date,
        CancellationToken cancellationToken = default);
}
