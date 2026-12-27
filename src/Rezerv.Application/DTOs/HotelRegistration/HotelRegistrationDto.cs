namespace Rezerv.Application.DTOs.HotelRegistration;

public sealed record HotelRegistrationDto(
    Guid Id,
    Guid ManagerId,
    Guid? HotelId,
    string Status,
    string? AdminNotes,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt,
    HotelRegistrationDataDto Data);
