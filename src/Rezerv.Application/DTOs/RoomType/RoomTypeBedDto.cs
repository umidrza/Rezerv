namespace Rezerv.Application.DTOs.RoomType;

/// <summary>Describes a bed type and its quantity in a room type.</summary>
public sealed record RoomTypeBedDto(string BedType, int Quantity);
