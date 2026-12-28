using Microsoft.Extensions.Logging;
using Rezerv.Application.DTOs.RoomType;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Mappings;
using Rezerv.Application.Security;
using Rezerv.Domain.Entities;
using Rezerv.Application.Constants;

namespace Rezerv.Application.Services;

public class RoomTypeService : IRoomTypeService
{
    private readonly IRoomTypeRepository _roomTypeRepository;
    private readonly IHotelRepository _hotelRepository;
    private readonly IHotelManagerRepository _hotelManagerRepository;
    private readonly IInAppNotificationService? _inAppNotificationService;
    private readonly ILogger<RoomTypeService>? _logger;
    private readonly IFileStorageService? _fileStorageService;

    public RoomTypeService(
        IRoomTypeRepository roomTypeRepository,
        IHotelRepository hotelRepository,
        IHotelManagerRepository hotelManagerRepository,
        IInAppNotificationService? inAppNotificationService = null,
        ILogger<RoomTypeService>? logger = null,
        IFileStorageService? fileStorageService = null)
    {
        _roomTypeRepository = roomTypeRepository;
        _hotelRepository = hotelRepository;
        _hotelManagerRepository = hotelManagerRepository;
        _inAppNotificationService = inAppNotificationService;
        _logger = logger;
        _fileStorageService = fileStorageService;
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
            Name = dto.Name.Trim(),
            Description = dto.Description?.Trim() ?? string.Empty,
            Capacity = dto.Capacity,
            MaximumAdults = dto.Capacity,
            PricePerNight = dto.PricePerNight
        };

        await _roomTypeRepository.AddAsync(roomType, cancellationToken);
        await NotifyLowerRateAsync(
            hotel,
            roomType,
            previousLowestRate,
            cancellationToken);

        return RoomTypeDtoMapper.Map(roomType);
    }

    public async Task<RoomTypeDto> CreateRoomTypeWizardAsync(
        CreateRoomTypeWizardDto dto,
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

        if (string.IsNullOrWhiteSpace(dto.Name) || dto.Name.Trim().Length > 100)
            throw new ArgumentException(
                "Room type name must be between 1 and 100 characters.");
        if (dto.Description?.Length > 1000)
            throw new ArgumentException("Room type description cannot exceed 1000 characters.");
        if (dto.RoomSizeSquareMeters is < 1 or > 5000)
            throw new ArgumentException("Room size must be between 1 and 5000 square meters.");
        if (dto.NumberOfPhysicalRooms <= 0 || dto.NumberOfPhysicalRooms > 1000)
            throw new ArgumentException("Physical room count must be between 1 and 1000.");
        if (dto.MaximumAdults <= 0 || dto.MaximumChildren < 0 ||
            dto.MaximumAdults + dto.MaximumChildren > 100)
        {
            throw new ArgumentException("Room capacity must be between 1 and 100 guests.");
        }
        if (dto.PricePerNight <= 0)
            throw new ArgumentException("Price must be greater than zero.");
        if (dto.PricePerNight > 99999999.99m)
            throw new ArgumentException("Price exceeds the supported maximum.");
        if (string.IsNullOrWhiteSpace(dto.RoomNumberPrefix) ||
            dto.RoomNumberPrefix.Length > 20 ||
            dto.RoomNumberPrefix.Any(character =>
                !char.IsAsciiLetterOrDigit(character) && character != '-'))
        {
            throw new ArgumentException(
                "Room number prefix can contain only letters, numbers, and hyphens.");
        }
        if (dto.Floor < 0 || dto.Floor > 200)
            throw new ArgumentException("Floor must be between 0 and 200.");
        if (dto.Beds is null ||
            dto.Beds.Count == 0 ||
            dto.Beds.Count > 20 ||
            dto.Beds.Any(bed =>
                string.IsNullOrWhiteSpace(bed.BedType) ||
                bed.BedType.Length > 40 ||
                bed.Quantity is < 1 or > 10))
        {
            throw new ArgumentException(
                "Provide between 1 and 20 valid bed configurations.");
        }
        if (dto.Amenities is null ||
            dto.Amenities.Count > 30 ||
            dto.Amenities.Any(amenity =>
                string.IsNullOrWhiteSpace(amenity) || amenity.Length > 100))
        {
            throw new ArgumentException("Amenities must contain no more than 30 valid values.");
        }
        if (dto.Beds
            .GroupBy(bed => bed.BedType.Trim(), StringComparer.OrdinalIgnoreCase)
            .Any(group => group.Sum(bed => bed.Quantity) > 10))
        {
            throw new ArgumentException(
                "A room type cannot have more than 10 beds of the same type.");
        }
        if (dto.Images is null)
            throw new ArgumentException("Image list is invalid.");
        if (dto.Images.Count > ImageUploadLimits.MaxRoomTypeImageCount)
            throw new ArgumentException("No more than 10 room type images can be uploaded.");
        if (dto.Images.Any(image =>
                image is null ||
                image.Length <= 0 ||
                image.Length > ImageUploadLimits.MaxFileSizeBytes))
        {
            throw new ArgumentException("Each image must be between 1 byte and 5 MB.");
        }
        if (_fileStorageService is null && dto.Images.Count > 0)
            throw new InvalidOperationException("Image storage is not configured.");

        var hotel = await _hotelRepository.GetByIdAsync(
            dto.HotelId,
            cancellationToken);
        if (hotel is null)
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

        var occupiedRoomNumbers = new HashSet<string>(
            await _roomTypeRepository.GetRoomNumbersByHotelIdAsync(
                dto.HotelId,
                cancellationToken),
            StringComparer.OrdinalIgnoreCase);
        var generatedRooms = new List<Room>(dto.NumberOfPhysicalRooms);
        for (var index = 1; generatedRooms.Count < dto.NumberOfPhysicalRooms; index++)
        {
            var roomNumber = $"{dto.RoomNumberPrefix.Trim()}-{index:D2}";
            if (!occupiedRoomNumbers.Add(roomNumber))
                continue;

            generatedRooms.Add(new Room
            {
                Id = Guid.NewGuid(),
                RoomNumber = roomNumber,
                Floor = dto.Floor,
                IsActive = true
            });
        }

        var roomType = new RoomType
        {
            Id = Guid.NewGuid(),
            HotelId = dto.HotelId,
            Name = dto.Name.Trim(),
            Description = dto.Description?.Trim() ?? string.Empty,
            Capacity = dto.MaximumAdults + dto.MaximumChildren,
            RoomSizeSquareMeters = dto.RoomSizeSquareMeters,
            MaximumAdults = dto.MaximumAdults,
            MaximumChildren = dto.MaximumChildren,
            PricePerNight = dto.PricePerNight,
            Beds = dto.Beds
                .GroupBy(bed => bed.BedType.Trim(), StringComparer.OrdinalIgnoreCase)
                .Select(group => new RoomTypeBed
                {
                    Id = Guid.NewGuid(),
                    BedType = group.First().BedType.Trim(),
                    Quantity = group.Sum(bed => bed.Quantity)
                })
                .ToList(),
            Amenities = dto.Amenities
                .Select(amenity => amenity.Trim())
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .Select(amenity => new RoomTypeAmenity
                {
                    Id = Guid.NewGuid(),
                    Name = amenity
                })
                .ToList(),
            Rooms = generatedRooms
        };

        var savedImageUrls = new List<string>();
        try
        {
            for (var index = 0; index < dto.Images.Count; index++)
            {
                var image = dto.Images[index];
                await using var imageStream = image.OpenReadStream();
                var imageUrl = await _fileStorageService!.SaveImageAsync(
                    imageStream,
                    image.FileName,
                    image.ContentType,
                    cancellationToken,
                    "room-types");
                savedImageUrls.Add(imageUrl);
                roomType.Images.Add(new RoomTypeImage
                {
                    Id = Guid.NewGuid(),
                    ImageUrl = imageUrl,
                    AltText = $"{roomType.Name} room",
                    DisplayOrder = index,
                    IsPrimary = index == 0
                });
            }

            await _roomTypeRepository.AddAsync(roomType, cancellationToken);
        }
        catch
        {
            await DeleteSavedImagesAsync(savedImageUrls);
            throw;
        }

        await NotifyLowerRateAsync(
            hotel,
            roomType,
            previousLowestRate,
            cancellationToken);

        return RoomTypeDtoMapper.Map(roomType);
    }

    public async Task<RoomTypeDto?> GetRoomTypeAsync(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var roomType = await _roomTypeRepository.GetByIdWithInventoryAsync(
            id,
            cancellationToken);

        return roomType == null ? null : RoomTypeDtoMapper.Map(roomType);
    }

    public async Task<RoomTypeDto?> UpdateRoomTypeAsync(
        Guid id,
        UpdateRoomTypeDto dto,
        Guid userId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        var roomType = await _roomTypeRepository.GetByIdWithInventoryAsync(
            id,
            cancellationToken);

        if (roomType == null)
            return null;

        await HotelManagerAuthorization.EnsureCanManageHotelAsync(
            _hotelManagerRepository,
            userId,
            roomType.HotelId,
            isAdmin,
            cancellationToken);

        if (string.IsNullOrWhiteSpace(dto.Name))
            throw new ArgumentException("Room type name is required.");

        if (dto.Capacity <= 0)
            throw new ArgumentException("Capacity must be greater than zero.");

        if (dto.PricePerNight <= 0)
            throw new ArgumentException("Price must be greater than zero.");

        roomType.Name = dto.Name.Trim();
        roomType.Description = dto.Description.Trim();
        roomType.PricePerNight = dto.PricePerNight;

        if (dto.RoomSizeSquareMeters.HasValue)
            roomType.RoomSizeSquareMeters = dto.RoomSizeSquareMeters.Value;

        if (dto.MaximumAdults.HasValue)
        {
            roomType.MaximumAdults = dto.MaximumAdults.Value;
            roomType.MaximumChildren = dto.MaximumChildren ?? roomType.MaximumChildren;
            roomType.Capacity = roomType.MaximumAdults + roomType.MaximumChildren;
        }
        else
        {
            roomType.Capacity = dto.Capacity;
            roomType.MaximumAdults = dto.Capacity;
            roomType.MaximumChildren = 0;
        }

        if (dto.Beds is not null)
        {
            if (dto.Beds.Count is < 1 or > 20)
                throw new ArgumentException("Provide between 1 and 20 bed configurations.");
            if (dto.Beds.Any(bed =>
                string.IsNullOrWhiteSpace(bed.BedType) ||
                bed.BedType.Length > 40 ||
                bed.Quantity is < 1 or > 10))
                throw new ArgumentException("Beds must contain valid types and quantities.");
            if (dto.Beds
                .GroupBy(bed => bed.BedType.Trim(), StringComparer.OrdinalIgnoreCase)
                .Any(group => group.Sum(bed => bed.Quantity) > 10))
                throw new ArgumentException("Each bed type can have at most 10 units.");

            roomType.Beds.Clear();
            foreach (var bed in dto.Beds
                .GroupBy(b => b.BedType.Trim(), StringComparer.OrdinalIgnoreCase))
            {
                roomType.Beds.Add(new RoomTypeBed
                {
                    Id = Guid.NewGuid(),
                    BedType = bed.First().BedType.Trim(),
                    Quantity = bed.Sum(b => b.Quantity),
                });
            }
        }

        if (dto.Amenities is not null)
        {
            if (dto.Amenities.Count > 30 ||
                dto.Amenities.Any(amenity =>
                    string.IsNullOrWhiteSpace(amenity) || amenity.Length > 100))
                throw new ArgumentException("Amenities must contain no more than 30 valid values.");

            roomType.Amenities.Clear();
            foreach (var amenity in dto.Amenities
                .Where(a => !string.IsNullOrWhiteSpace(a))
                .Select(a => a.Trim())
                .Distinct(StringComparer.OrdinalIgnoreCase))
            {
                roomType.Amenities.Add(new RoomTypeAmenity
                {
                    Id = Guid.NewGuid(),
                    Name = amenity,
                });
            }
        }

        await _roomTypeRepository.UpdateAsync(roomType, cancellationToken);

        return RoomTypeDtoMapper.Map(roomType);
    }

    public async Task<List<RoomTypeDto>> GetRoomTypesByHotelAsync(
        Guid hotelId,
        CancellationToken cancellationToken = default)
    {
        var roomTypes = await _roomTypeRepository.GetByHotelIdWithInventoryAsync(
            hotelId,
            cancellationToken);

        return roomTypes.Select(RoomTypeDtoMapper.Map).ToList();
    }

    private async Task NotifyLowerRateAsync(
        Hotel hotel,
        RoomType roomType,
        decimal? previousLowestRate,
        CancellationToken cancellationToken)
    {
        if (!previousLowestRate.HasValue ||
            roomType.PricePerNight >= previousLowestRate.Value ||
            _inAppNotificationService is null)
        {
            return;
        }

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

    private async Task DeleteSavedImagesAsync(IReadOnlyCollection<string> imageUrls)
    {
        if (_fileStorageService is null)
            return;

        foreach (var imageUrl in imageUrls)
        {
            try
            {
                await _fileStorageService.DeleteImageAsync(
                    imageUrl,
                    CancellationToken.None);
            }
            catch (Exception exception)
            {
                _logger?.LogWarning(
                    exception,
                    "Could not remove room type image {ImageUrl} after a failed room type save.",
                    imageUrl);
            }
        }
    }
}