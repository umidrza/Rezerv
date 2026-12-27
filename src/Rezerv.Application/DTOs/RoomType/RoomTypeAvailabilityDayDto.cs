namespace Rezerv.Application.DTOs.RoomType;

public sealed record RoomTypeAvailabilityDayDto(
    DateOnly Date,
    int TotalInventory,
    int ReservedInventory,
    int AvailableInventory,
    bool IsBlocked);
