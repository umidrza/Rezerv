using Rezerv.Application.DTOs.RoomType;
using Rezerv.Domain.Entities;

namespace Rezerv.Application.Mappings;

public static class RoomTypeDtoMapper
{
    public static RoomTypeDto Map(RoomType roomType)
    {
        return new RoomTypeDto
        {
            Id = roomType.Id,
            HotelId = roomType.HotelId,
            Name = roomType.Name,
            Description = roomType.Description,
            Capacity = roomType.Capacity,
            PricePerNight = roomType.PricePerNight
        };
    }
}
