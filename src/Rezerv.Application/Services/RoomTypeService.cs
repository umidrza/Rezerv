using Microsoft.Extensions.Logging;
using Rezerv.Application.DTOs.RoomType;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Mappings;
using Rezerv.Application.Security;
using Rezerv.Domain.Entities;

namespace Rezerv.Application.Services;

public class RoomTypeService : IRoomTypeService
{
    private readonly IRoomTypeRepository _roomTypeRepository;
    private readonly IHotelRepository _hotelRepository;
    private readonly IHotelManagerRepository _hotelManagerRepository;
    private readonly IInAppNotificationService? _inAppNotificationService;
    private readonly ILogger<RoomTypeService>? _logger;

    public RoomTypeService(
        IRoomTypeRepository roomTypeRepository,
        IHotelRepository hotelRepository,
        IHotelManagerRepository hotelManagerRepository,
        IInAppNotificationService? inAppNotificationService = null,
        ILogger<RoomTypeService>? logger = null)
    {
        _roomTypeRepository = roomTypeRepository;
        _hotelRepository = hotelRepository;
        _hotelManagerRepository = hotelManagerRepository;
        _inAppNotificationService = inAppNotificationService;
        _logger = logger;
    }

    public async Task<RoomTypeDto> CreateRoomTypeAsync(
        CreateRoomTypeDto dto,
        Guid userId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        await HotelManagerAuthorization.EnsureCanManageHotelAsync(
            _hotelManagerRepository,
            userId,
            dto.HotelId,
            isAdmin,
            cancellationToken);
        
        if (string.IsNullOrWhiteSpace(dto.Name))
            throw new ArgumentException("Room type name is required.");

        if (dto.Capacity <= 0)
            throw new ArgumentException("Capacity must be greater than zero.");

        if (dto.PricePerNight <= 0)
            throw new ArgumentException("Price must be greater than zero.");

        var hotel = await _hotelRepository.GetByIdAsync(
            dto.HotelId,
            cancellationToken);

        if (hotel == null)
            throw new ArgumentException("Hotel not found.");

        decimal? previousLowestRate = null;
        if (_inAppNotificationService is not null)
        {
            var existingRoomTypes = await _roomTypeRepository.GetByHotelIdAsync(
                dto.HotelId,
                cancellationToken);
            if (existingRoomTypes.Count > 0)
                previousLowestRate = existingRoomTypes.Min(roomType => roomType.PricePerNight);
        }

        var roomType = new RoomType
        {
            Id = Guid.NewGuid(),
            HotelId = dto.HotelId,
            Name = dto.Name,
            Description = dto.Description,
            Capacity = dto.Capacity,
            PricePerNight = dto.PricePerNight
        };

        await _roomTypeRepository.AddAsync(roomType, cancellationToken);

        if (previousLowestRate.HasValue &&
            dto.PricePerNight < previousLowestRate.Value &&
            _inAppNotificationService is not null)
        {
            try
            {
                await _inAppNotificationService.NotifyLowerHotelRateAsync(
                    hotel.Id,
                    hotel.Name,
                    roomType.Id,
                    roomType.PricePerNight,
                    cancellationToken);
            }
            catch (OperationCanceledException) when (
                cancellationToken.IsCancellationRequested)
            {
            }
            catch (Exception exception)
            {
                _logger?.LogError(
                    exception,
                    "Could not create price alert notifications for hotel {HotelId}.",
                    hotel.Id);
            }
        }

        return RoomTypeDtoMapper.Map(roomType);
    }

    public async Task<RoomTypeDto?> GetRoomTypeAsync(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var roomType = await _roomTypeRepository.GetByIdAsync(
            id,
            cancellationToken);

        return roomType == null ? null : RoomTypeDtoMapper.Map(roomType);
    }

    public async Task<List<RoomTypeDto>> GetRoomTypesByHotelAsync(
        Guid hotelId,
        CancellationToken cancellationToken = default)
    {
        var roomTypes = await _roomTypeRepository.GetByHotelIdAsync(
            hotelId,
            cancellationToken);

        return roomTypes.Select(RoomTypeDtoMapper.Map).ToList();
    }
}