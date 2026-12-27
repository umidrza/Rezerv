namespace Rezerv.Application.DTOs.RoomType;

public sealed record RoomTypeAvailabilityCalendarDto(
    Guid RoomTypeId,
    string RoomTypeName,
    int PhysicalRoomCount,
    IReadOnlyList<RoomTypeAvailabilityDayDto> Days);
