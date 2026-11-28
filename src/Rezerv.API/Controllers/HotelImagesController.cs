using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Rezerv.Application.Constants;
using Rezerv.Application.DTOs.Hotel;
using Rezerv.Application.Interfaces;

namespace Rezerv.API.Controllers;

[ApiController]
[Route("api/hotel-images")]
public class HotelImagesController : ApiControllerBase
{
    private readonly IHotelImageService _hotelImageService;

    public HotelImagesController(IHotelImageService hotelImageService)
    {
        _hotelImageService = hotelImageService;
    }

    [HttpPost]
    [Authorize(Roles = "Admin,HotelManager")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(ImageUploadLimits.MaxMultipartRequestSizeBytes)]
    [RequestFormLimits(
        MultipartBodyLengthLimit = ImageUploadLimits.MaxMultipartRequestSizeBytes)]
    public async Task<IActionResult> AddImage(
        [FromForm] CreateHotelImageDto dto,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var isAdmin = User.IsInRole("Admin");

        var result = await _hotelImageService.AddImageAsync(
            dto,
            userId,
            isAdmin,
            cancellationToken);

        return Ok(result);
    }

    [HttpGet("hotel/{hotelId:guid}")]
    public async Task<IActionResult> GetHotelImages(
        Guid hotelId,
        CancellationToken cancellationToken)
    {
        var images = await _hotelImageService.GetHotelImagesAsync(
            hotelId,
            cancellationToken);
        return Ok(images);
    }

    [HttpPut("{hotelId:guid}/{imageId:guid}/primary")]
    [Authorize(Roles = "Admin,HotelManager")]
    public async Task<IActionResult> SetPrimaryImage(
        Guid hotelId,
        Guid imageId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var isAdmin = User.IsInRole("Admin");

        await _hotelImageService.SetPrimaryImageAsync(
            hotelId,
            imageId,
            userId,
            isAdmin,
            cancellationToken);

        return NoContent();
    }

    [HttpDelete("{hotelId:guid}/{imageId:guid}")]
    [Authorize(Roles = "Admin,HotelManager")]
    public async Task<IActionResult> DeleteImage(
        Guid hotelId,
        Guid imageId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var isAdmin = User.IsInRole("Admin");

        await _hotelImageService.DeleteImageAsync(
            hotelId,
            imageId,
            userId,
            isAdmin,
            cancellationToken);

        return NoContent();
    }
}