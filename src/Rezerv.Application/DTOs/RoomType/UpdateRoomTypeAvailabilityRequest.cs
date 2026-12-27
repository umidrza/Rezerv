using System.ComponentModel.DataAnnotations;

namespace Rezerv.Application.DTOs.RoomType;

public sealed record UpdateRoomTypeAvailabilityRequest
{
    [Required]
    public DateOnly Date { get; init; }

    [Range(0, int.MaxValue)]
    public int AvailableInventory { get; init; }
}
