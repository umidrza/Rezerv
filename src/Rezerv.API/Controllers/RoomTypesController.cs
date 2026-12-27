using Microsoft.AspNetCore.Mvc;
using Rezerv.Application.DTOs.RoomType;
using Rezerv.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
namespace Rezerv.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class RoomTypesController : ApiControllerBase
{
    private readonly IRoomTypeService _roomTypeService;

    public RoomTypesController(IRoomTypeService roomTypeService)
    {
        _roomTypeService = roomTypeService;
    }

    [HttpPost]
    [Authorize(Roles = "Admin,HotelManager")]
    public async Task<IActionResult> CreateRoomType(
        CreateRoomTypeDto dto,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var isAdmin = User.IsInRole("Admin");

        var roomType = await _roomTypeService.CreateRoomTypeAsync(
            dto,
            userId,
            isAdmin,
            cancellationToken);

        return Ok(roomType);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = "Admin,HotelManager")]
    public async Task<IActionResult> UpdateRoomType(
        Guid id,
        UpdateRoomTypeDto dto,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var roomType = await _roomTypeService.UpdateRoomTypeAsync(
            id,
            dto,
            userId,
            User.IsInRole("Admin"),
            cancellationToken);

        return roomType == null ? NotFound() : Ok(roomType);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetRoomType(
        Guid id,
        CancellationToken cancellationToken)
    {
        var roomType = await _roomTypeService.GetRoomTypeAsync(
            id,
            cancellationToken);

        if (roomType == null)
            return NotFound();

        return Ok(roomType);
    }

    [HttpGet("hotel/{hotelId:guid}")]
    public async Task<IActionResult> GetRoomTypesByHotel(
        Guid hotelId,
        CancellationToken cancellationToken)
    {
        var roomTypes = await _roomTypeService.GetRoomTypesByHotelAsync(
            hotelId,
            cancellationToken);

        return Ok(roomTypes);
    }
}