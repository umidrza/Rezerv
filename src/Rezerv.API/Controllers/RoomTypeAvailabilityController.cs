using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Rezerv.Application.DTOs.RoomType;
using Rezerv.Application.Interfaces;

namespace Rezerv.API.Controllers;

[ApiController]
[Route("api/roomtypes/{roomTypeId:guid}/availability")]
[Authorize(Roles = "Admin,HotelManager")]
public sealed class RoomTypeAvailabilityController : ApiControllerBase
{
    private readonly IRoomTypeAvailabilityService _availabilityService;

    public RoomTypeAvailabilityController(
        IRoomTypeAvailabilityService availabilityService)
    {
        _availabilityService = availabilityService;
    }

    /// <summary>Returns daily room inventory for a room type and calendar month.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(RoomTypeAvailabilityCalendarDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetCalendar(
        Guid roomTypeId,
        [FromQuery] int year,
        [FromQuery] int month,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var calendar = await _availabilityService.GetCalendarAsync(
            roomTypeId,
            year,
            month,
            userId,
            User.IsInRole("Admin"),
            cancellationToken);

        return calendar is null ? NotFound() : Ok(calendar);
    }

    /// <summary>Sets the remaining sellable units for a future date.</summary>
    [HttpPut]
    [ProducesResponseType(typeof(RoomTypeAvailabilityDayDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> SetAvailability(
        Guid roomTypeId,
        UpdateRoomTypeAvailabilityRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var day = await _availabilityService.SetAvailableInventoryAsync(
            roomTypeId,
            request,
            userId,
            User.IsInRole("Admin"),
            cancellationToken);

        return day is null ? NotFound() : Ok(day);
    }

    /// <summary>Blocks unreserved room inventory for a future date.</summary>
    [HttpPost("block")]
    [ProducesResponseType(typeof(RoomTypeAvailabilityDayDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> BlockRemainingUnits(
        Guid roomTypeId,
        BlockRoomTypeAvailabilityRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var day = await _availabilityService.BlockRemainingUnitsAsync(
            roomTypeId,
            request,
            userId,
            User.IsInRole("Admin"),
            cancellationToken);

        return day is null ? NotFound() : Ok(day);
    }
}
