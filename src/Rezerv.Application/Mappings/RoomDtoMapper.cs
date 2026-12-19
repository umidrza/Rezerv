using Rezerv.Application.DTOs.Room;
using Rezerv.Domain.Entities;

namespace Rezerv.Application.Mappings;

public static class RoomDtoMapper
{
    public static RoomDto Map(Room room)
    {
        return new RoomDto
        {
            Id = room.Id,
            RoomTypeId = room.RoomTypeId,
            RoomNumber = room.RoomNumber,
            Floor = room.Floor,
            IsActive = room.IsActive,
            PrimaryImageId = room.PrimaryImageId,
            Images = room.Images
                .OrderBy(image => image.DisplayOrder)
                .Select(image => new RoomImageDto
                {
                    Id = image.Id,
                    RoomId = image.RoomId,
                    ImageUrl = image.ImageUrl,
                    AltText = image.AltText,
                    DisplayOrder = image.DisplayOrder,
                    IsPrimary = image.IsPrimary,
                    CreatedAt = image.CreatedAt
                }).ToList()
        };
    }
}
