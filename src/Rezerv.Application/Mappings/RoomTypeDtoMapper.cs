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
            RoomSizeSquareMeters = roomType.RoomSizeSquareMeters,
            MaximumAdults = roomType.MaximumAdults,
            MaximumChildren = roomType.MaximumChildren,
            PricePerNight = roomType.PricePerNight,
            PhysicalRoomCount = roomType.Rooms.Count,
            ActiveRoomCount = roomType.Rooms.Count(room => room.IsActive),
            ImageUrl = roomType.Images
                .OrderBy(image => image.DisplayOrder)
                .Select(image => image.ImageUrl)
                .FirstOrDefault()
                ?? roomType.Rooms
                    .OrderBy(room => room.RoomNumber)
                    .Select(room => room.PrimaryImage == null
                        ? null
                        : room.PrimaryImage.ImageUrl)
                    .FirstOrDefault(imageUrl => imageUrl != null),
            Beds = roomType.Beds
                .OrderBy(bed => bed.BedType)
                .Select(bed => new RoomTypeBedDto(bed.BedType, bed.Quantity))
                .ToList(),
            Amenities = roomType.Amenities
                .OrderBy(amenity => amenity.Name)
                .Select(amenity => amenity.Name)
                .ToList()
        };
    }
}
