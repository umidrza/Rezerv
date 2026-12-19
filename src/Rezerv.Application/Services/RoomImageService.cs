using Rezerv.Application.DTOs.Room;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Security;
using Rezerv.Domain.Entities;

namespace Rezerv.Application.Services;

public class RoomImageService : IRoomImageService
{
    private readonly IRoomImageRepository _roomImageRepository;
    private readonly IRoomManagementRepository _roomRepository;
    private readonly IHotelManagerRepository _hotelManagerRepository;
    private readonly IFileStorageService _fileStorageService;

    public RoomImageService(
        IRoomImageRepository roomImageRepository,
        IRoomManagementRepository roomRepository,
        IHotelManagerRepository hotelManagerRepository,
        IFileStorageService fileStorageService)
    {
        _roomImageRepository = roomImageRepository;
        _roomRepository = roomRepository;
        _hotelManagerRepository = hotelManagerRepository;
        _fileStorageService = fileStorageService;
    }

    public async Task<RoomImageDto> AddImageAsync(CreateRoomImageDto dto, Guid userId, bool isAdmin, CancellationToken cancellationToken = default)
    {
        var room = await GetAuthorizedRoomAsync(dto.RoomId, userId, isAdmin, cancellationToken);
        if (dto.File == null || dto.File.Length == 0)
            throw new ArgumentException("Image file is required.");

        var existing = await _roomImageRepository.GetByRoomIdAsync(room.Id, cancellationToken);
        await using var stream = dto.File.OpenReadStream();
        var url = await _fileStorageService.SaveImageAsync(stream, dto.File.FileName, dto.File.ContentType, cancellationToken, "rooms");

        var image = new RoomImage
        {
            Id = Guid.NewGuid(),
            RoomId = room.Id,
            ImageUrl = url,
            AltText = dto.AltText?.Trim() ?? string.Empty,
            DisplayOrder = existing.Count == 0 ? 0 : existing.Max(i => i.DisplayOrder) + 1,
            IsPrimary = existing.Count == 0,
            CreatedAt = DateTime.UtcNow
        };

        try
        {
            await _roomImageRepository.AddAsync(image, cancellationToken);
            if (image.IsPrimary)
            {
                room.PrimaryImageId = image.Id;
                await _roomRepository.UpdateAsync(room, cancellationToken);
            }
        }
        catch
        {
            await TryDeleteAsync(url);
            throw;
        }

        return Map(image);
    }

    public async Task<List<RoomImageDto>> GetImagesAsync(Guid roomId, CancellationToken cancellationToken = default)
    {
        var images = await _roomImageRepository.GetByRoomIdAsync(roomId, cancellationToken);
        return images.Select(Map).ToList();
    }

    public async Task SetPrimaryAsync(Guid roomId, Guid imageId, Guid userId, bool isAdmin, CancellationToken cancellationToken = default)
    {
        var room = await GetAuthorizedRoomAsync(roomId, userId, isAdmin, cancellationToken);
        var images = await _roomImageRepository.GetByRoomIdAsync(roomId, cancellationToken);
        var selected = images.FirstOrDefault(image => image.Id == imageId)
            ?? throw new ArgumentException("Image not found.");

        foreach (var image in images)
            image.IsPrimary = image.Id == selected.Id;

        room.PrimaryImageId = selected.Id;
        await _roomImageRepository.UpdateRangeAsync(images, cancellationToken);
        await _roomRepository.UpdateAsync(room, cancellationToken);
    }

    public async Task ReorderAsync(Guid roomId, ReorderRoomImagesDto dto, Guid userId, bool isAdmin, CancellationToken cancellationToken = default)
    {
        await GetAuthorizedRoomAsync(roomId, userId, isAdmin, cancellationToken);
        var images = await _roomImageRepository.GetByRoomIdAsync(roomId, cancellationToken);
        var requested = dto.ImageIds.Distinct().ToList();
        if (requested.Count != images.Count || requested.Any(id => images.All(image => image.Id != id)))
            throw new ArgumentException("The reordered image list must contain every room image exactly once.");

        foreach (var image in images)
            image.DisplayOrder = requested.IndexOf(image.Id);

        await _roomImageRepository.UpdateRangeAsync(images, cancellationToken);
    }

    public async Task DeleteAsync(Guid roomId, Guid imageId, Guid userId, bool isAdmin, CancellationToken cancellationToken = default)
    {
        var room = await GetAuthorizedRoomAsync(roomId, userId, isAdmin, cancellationToken);
        var images = await _roomImageRepository.GetByRoomIdAsync(roomId, cancellationToken);
        var image = images.FirstOrDefault(item => item.Id == imageId)
            ?? throw new ArgumentException("Image not found.");

        await _roomImageRepository.DeleteAsync(image, cancellationToken);
        if (room.PrimaryImageId == image.Id)
        {
            room.PrimaryImageId = null;
            var remaining = images.Where(item => item.Id != image.Id).OrderBy(item => item.DisplayOrder).ToList();
            if (remaining.Count > 0)
            {
                remaining[0].IsPrimary = true;
                room.PrimaryImageId = remaining[0].Id;
                await _roomImageRepository.UpdateRangeAsync(remaining, cancellationToken);
            }
            await _roomRepository.UpdateAsync(room, cancellationToken);
        }
        await TryDeleteAsync(image.ImageUrl);
    }

    private async Task<Room> GetAuthorizedRoomAsync(Guid roomId, Guid userId, bool isAdmin, CancellationToken cancellationToken)
    {
        var room = await _roomRepository.GetByIdAsync(roomId, cancellationToken)
            ?? throw new ArgumentException("Room not found.");
        await HotelManagerAuthorization.EnsureCanManageHotelAsync(
            _hotelManagerRepository, userId, room.RoomType.HotelId, isAdmin, cancellationToken);
        return room;
    }

    private async Task TryDeleteAsync(string url)
    {
        try { await _fileStorageService.DeleteImageAsync(url); }
        catch { /* Storage cleanup is best-effort after metadata failure or delete. */ }
    }

    private static RoomImageDto Map(RoomImage image) => new()
    {
        Id = image.Id,
        RoomId = image.RoomId,
        ImageUrl = image.ImageUrl,
        AltText = image.AltText,
        DisplayOrder = image.DisplayOrder,
        IsPrimary = image.IsPrimary,
        CreatedAt = image.CreatedAt
    };
}
