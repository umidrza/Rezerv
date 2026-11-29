using Microsoft.AspNetCore.Mvc;
using Rezerv.Application.DTOs.Hotel;
using Rezerv.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;

namespace Rezerv.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class HotelsController : ApiControllerBase
{
    private readonly IHotelService _hotelService;

    public HotelsController(IHotelService hotelService)
    {
        _hotelService = hotelService;
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> CreateHotel(
        CreateHotelDto dto,
        CancellationToken cancellationToken)
    {
        var hotel = await _hotelService.CreateHotelAsync(
            dto,
            cancellationToken);
        return CreatedAtAction(nameof(GetHotel), new { id = hotel.Id }, hotel);
    }

    [HttpGet]
    public async Task<IActionResult> GetAllHotels(
        [FromQuery] SearchHotelsDto dto,
        CancellationToken cancellationToken)
    {
        var hotels = await _hotelService.GetAllHotelsAsync(
            dto,
            cancellationToken);
        return Ok(hotels);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetHotel(
        Guid id,
        CancellationToken cancellationToken)
    {
        var hotel = await _hotelService.GetHotelAsync(id, cancellationToken);

        if (hotel == null)
            return NotFound();

        return Ok(hotel);
    }

    [HttpGet("search")]
    public async Task<IActionResult> SearchHotels(
        [FromQuery] SearchHotelsDto dto,
        CancellationToken cancellationToken)
    {
        var hotels = await _hotelService.SearchHotelsAsync(
            dto,
            cancellationToken);

        return Ok(hotels);
    }

    [HttpGet("my-hotels")]
    [Authorize(Roles = "Admin,HotelManager")]
    public async Task<IActionResult> GetMyHotels(
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var isAdmin = User.IsInRole("Admin");

        var hotels = await _hotelService.GetMyHotelsAsync(
            userId,
            isAdmin,
            cancellationToken);

        return Ok(hotels);
    }


    [HttpPut("{id:guid}")]
    [Authorize(Roles = "Admin,HotelManager")]
    public async Task<IActionResult> UpdateHotel(
        Guid id,
        UpdateHotelDto dto,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var isAdmin = User.IsInRole("Admin");

        var hotel = await _hotelService.UpdateHotelAsync(
            id,
            dto,
            userId,
            isAdmin,
            cancellationToken);

        return Ok(hotel);
    }


    [HttpPut("{id:guid}/activate")]
    [Authorize(Roles = "Admin,HotelManager")]
    public async Task<IActionResult> ActivateHotel(
        Guid id,
        CancellationToken cancellationToken)
    {
        return await ChangeHotelStatus(id, true, cancellationToken);
    }

    [HttpPut("{id:guid}/deactivate")]
    [Authorize(Roles = "Admin,HotelManager")]
    public async Task<IActionResult> DeactivateHotel(
        Guid id,
        CancellationToken cancellationToken)
    {
        return await ChangeHotelStatus(id, false, cancellationToken);
    }

    private async Task<IActionResult> ChangeHotelStatus(
        Guid id,
        bool isActive,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var isAdmin = User.IsInRole("Admin");

        await _hotelService.SetHotelStatusAsync(
            id,
            isActive,
            userId,
            isAdmin,
            cancellationToken);

        return NoContent();
    }

}