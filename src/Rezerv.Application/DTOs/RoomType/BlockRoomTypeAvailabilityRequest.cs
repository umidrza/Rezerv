using System.ComponentModel.DataAnnotations;

namespace Rezerv.Application.DTOs.RoomType;

public sealed record BlockRoomTypeAvailabilityRequest
{
    [Required]
    public DateOnly Date { get; init; }
}
