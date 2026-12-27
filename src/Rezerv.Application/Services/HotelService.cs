using Rezerv.Application.DTOs.Hotel;
using Rezerv.Application.Interfaces;
using Rezerv.Domain.Entities;
using Rezerv.Application.DTOs.Common;
using Rezerv.Application.Mappings;
using Rezerv.Application.Security;
using Rezerv.Application.Validation;
using System.ComponentModel.DataAnnotations;
using System.Globalization;


namespace Rezerv.Application.Services;

public class HotelService : IHotelService
{
    private readonly IHotelRepository _hotelRepository;
    private readonly IHotelImageRepository _hotelImageRepository;
    private readonly IHotelReviewRepository _reviewRepository;

    public HotelService(
        IHotelRepository hotelRepository,
        IHotelImageRepository hotelImageRepository,
        IHotelReviewRepository reviewRepository)
    {
        _hotelRepository = hotelRepository;
        _hotelImageRepository = hotelImageRepository;
        _reviewRepository = reviewRepository;
    }

    public async Task<HotelDto> CreateHotelAsync(
        CreateHotelDto dto,
        CancellationToken cancellationToken = default)
    {
        HotelValidation.ValidateName(dto.Name);
        HotelValidation.ValidateStarRating(dto.StarRating);

        var imageUrlError = HotelValidation.GetPrimaryImageUrlError(
            dto.PrimaryImageUrl);
        if (imageUrlError is not null)
            throw new ArgumentException(imageUrlError);

        var hotel = new Hotel
        {
            Id = Guid.NewGuid(),
            Name = dto.Name,
            Description = dto.Description,
            Address = dto.Address,
            City = dto.City,
            Country = dto.Country,
            StarRating = dto.StarRating,
            IsActive = true
        };

        await _hotelRepository.AddAsync(hotel, cancellationToken);

        if (!string.IsNullOrWhiteSpace(dto.PrimaryImageUrl))
        {
            var image = new HotelImage
            {
                Id = Guid.NewGuid(),
                HotelId = hotel.Id,
                ImageUrl = dto.PrimaryImageUrl
            };

            await _hotelImageRepository.AddAsync(image, cancellationToken);

            hotel.PrimaryImageId = image.Id;
            hotel.PrimaryImage = image;

            await _hotelRepository.UpdateAsync(hotel, cancellationToken);
        }

        return HotelDtoMapper.Map(hotel);
    }

    public async Task<HotelDto?> GetHotelAsync(
        Guid id,
        CancellationToken cancellationToken = default)
    {
        var hotel = await _hotelRepository.GetByIdAsync(id, cancellationToken);

        if (hotel == null)
            return null;

        var ratings = await _reviewRepository.GetRatingsByHotelIdsAsync(
            new[] { hotel.Id },
            cancellationToken);

        return HotelDtoMapper.Map(hotel, ratings);
    }

    public Task<PaginatedResultDto<HotelDto>> GetAllHotelsAsync(
        SearchHotelsDto dto,
        CancellationToken cancellationToken = default)
    {
        return SearchHotelsAsync(dto, cancellationToken);
    }

    public async Task<PaginatedResultDto<HotelDto>> SearchHotelsAsync(
        SearchHotelsDto dto,
        CancellationToken cancellationToken = default)
    {
        // Validate search filters
        if (dto.StarRating.HasValue)
            HotelValidation.ValidateStarRating(dto.StarRating.Value);

        if (dto.MinimumAverageRating.HasValue &&
            (dto.MinimumAverageRating < 1 || dto.MinimumAverageRating > 5))
        {
            throw new ArgumentException("Minimum average rating must be between 1 and 5.");
        }

        if (!string.IsNullOrWhiteSpace(dto.SortBy) &&
            !new[] { "Name", "StarRating", "AverageRating" }
                .Contains(dto.SortBy, StringComparer.OrdinalIgnoreCase))
        {
            throw new ArgumentException("Invalid sort option.");
        }

        if (dto.CheckIn.HasValue != dto.CheckOut.HasValue)
        {
            throw new ArgumentException("Both check-in and check-out dates are required.");
        }

        if (dto.CheckIn.HasValue)
        {
            BookingDateValidation.ValidateCheckOutAfterCheckIn(
                dto.CheckIn.Value,
                dto.CheckOut!.Value);
            BookingDateValidation.ValidateCheckInNotInPast(dto.CheckIn.Value);
        }

        if (dto.NumberOfGuests.HasValue && dto.NumberOfGuests <= 0)
        {
            throw new ArgumentException("Number of guests must be greater than zero.");
        }

        if (dto.Page < 1)
        {
            throw new ArgumentException("Page must be at least 1.");
        }

        if (dto.PageSize < 1 || dto.PageSize > 100)
        {
            throw new ArgumentException("Page size must be between 1 and 100.");
        }

        // Ensure dates are UTC
        if (dto.CheckIn.HasValue)
        {
            dto.CheckIn = DateTime.SpecifyKind(dto.CheckIn.Value, DateTimeKind.Utc);
            dto.CheckOut = DateTime.SpecifyKind(dto.CheckOut!.Value, DateTimeKind.Utc);
        }

        // Paginated items and total count use the same hotel predicate.
        // Ratings are fetched separately only for the returned page.
        // Database query-plan review should precede any denormalization or
        // extra indexes for hotel, review, room, booking, and status fields.
        var hotels = await _hotelRepository.SearchAsync(dto, cancellationToken);
        var totalCount = await _hotelRepository.CountSearchResultsAsync(
            dto,
            cancellationToken);

        var ratings = await _reviewRepository.GetRatingsByHotelIdsAsync(
            hotels.Select(h => h.Id),
            cancellationToken);

        var items = hotels
            .Select(hotel => HotelDtoMapper.Map(hotel, ratings))
            .ToList();

        return new PaginatedResultDto<HotelDto>
        {
            Items = items,
            Page = dto.Page,
            PageSize = dto.PageSize,
            TotalCount = totalCount,
            TotalPages = (int)Math.Ceiling((double)totalCount / dto.PageSize)
        };
    }

    public async Task<List<HotelDto>> GetMyHotelsAsync(
        Guid userId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        var hotels = isAdmin
            ? await _hotelRepository.GetAllAsync(cancellationToken)
            : await _hotelRepository.GetByManagerIdAsync(
                userId,
                cancellationToken);

        var ratings = await _reviewRepository.GetRatingsByHotelIdsAsync(
            hotels.Select(h => h.Id),
            cancellationToken);

        return hotels.Select(h => HotelDtoMapper.Map(h, ratings)).ToList();
    }

    public async Task<HotelDto> UpdateHotelAsync(
        Guid hotelId,
        UpdateHotelDto dto,
        Guid userId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        var hotel = await _hotelRepository.GetByIdAsync(
            hotelId,
            cancellationToken);

        if (hotel == null)
            throw new KeyNotFoundException("Hotel not found.");

        HotelManagerAuthorization.EnsureCanManageHotel(
            isAdmin,
            hotel.HotelManagers.Any(hm => hm.UserId == userId));

        HotelValidation.ValidateName(dto.Name);
        HotelValidation.ValidateStarRating(dto.StarRating);
        ValidateHotelProfile(dto);

        if (HotelValidation.GetPrimaryImageUrlError(dto.PrimaryImageUrl) is not null)
            throw new ArgumentException("Invalid primary image URL.");

        hotel.Name = dto.Name;
        hotel.Description = dto.Description;
        hotel.Address = dto.Address;
        hotel.City = dto.City;
        hotel.Country = dto.Country;
        hotel.StarRating = dto.StarRating;
        hotel.HotelType = dto.HotelType?.Trim() ?? hotel.HotelType;
        hotel.ContactEmail = dto.ContactEmail?.Trim() ?? hotel.ContactEmail;
        hotel.ContactPhone = dto.ContactPhone?.Trim() ?? hotel.ContactPhone;
        hotel.SeoTitle = dto.SeoTitle?.Trim() ?? hotel.SeoTitle;
        hotel.SeoDescription = dto.SeoDescription?.Trim() ?? hotel.SeoDescription;
        hotel.CheckInTime = dto.CheckInTime?.Trim() ?? hotel.CheckInTime;
        hotel.CheckOutTime = dto.CheckOutTime?.Trim() ?? hotel.CheckOutTime;
        hotel.CancellationPolicy =
            dto.CancellationPolicy?.Trim() ?? hotel.CancellationPolicy;
        hotel.HouseRules = dto.HouseRules?.Trim() ?? hotel.HouseRules;

        if (dto.Facilities is not null)
        {
            hotel.Facilities.Clear();
            foreach (var facility in dto.Facilities
                         .Select(item => item.Trim())
                         .Distinct(StringComparer.OrdinalIgnoreCase))
            {
                hotel.Facilities.Add(new HotelFacility
                {
                    Id = Guid.NewGuid(),
                    HotelId = hotel.Id,
                    Name = facility
                });
            }
        }

        hotel.UpdatedAt = DateTimeOffset.UtcNow;

        // Update or create primary image
        if (!string.IsNullOrWhiteSpace(dto.PrimaryImageUrl))
        {
            if (hotel.PrimaryImage != null)
            {
                hotel.PrimaryImage.ImageUrl = dto.PrimaryImageUrl;

                await _hotelImageRepository.UpdateRangeAsync(
                    new List<HotelImage> { hotel.PrimaryImage },
                    cancellationToken);
            }
            else
            {
                var image = new HotelImage
                {
                    Id = Guid.NewGuid(),
                    HotelId = hotel.Id,
                    ImageUrl = dto.PrimaryImageUrl
                };

                await _hotelImageRepository.AddAsync(image, cancellationToken);

                hotel.PrimaryImageId = image.Id;
                hotel.PrimaryImage = image;
            }
        }

        await _hotelRepository.UpdateAsync(hotel, cancellationToken);

        return HotelDtoMapper.Map(hotel);
    }


    public async Task SetHotelStatusAsync(
        Guid hotelId,
        bool isActive,
        Guid userId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        var hotel = await _hotelRepository.GetByIdAsync(
            hotelId,
            cancellationToken);

        if (hotel == null)
            throw new KeyNotFoundException("Hotel not found.");

        HotelManagerAuthorization.EnsureCanManageHotel(
            isAdmin,
            hotel.HotelManagers.Any(hm => hm.UserId == userId));

        hotel.IsActive = isActive;
        hotel.UpdatedAt = DateTimeOffset.UtcNow;

        await _hotelRepository.UpdateAsync(hotel, cancellationToken);
    }

    private static void ValidateHotelProfile(UpdateHotelDto dto)
    {
        if (!string.IsNullOrWhiteSpace(dto.ContactEmail) &&
            !new EmailAddressAttribute().IsValid(dto.ContactEmail))
        {
            throw new ArgumentException("Contact email is invalid.");
        }

        if (!string.IsNullOrWhiteSpace(dto.ContactPhone) &&
            !new PhoneAttribute().IsValid(dto.ContactPhone))
        {
            throw new ArgumentException("Contact phone is invalid.");
        }

        if (dto.Facilities?.Any(facility =>
                string.IsNullOrWhiteSpace(facility) || facility.Length > 100) == true)
        {
            throw new ArgumentException(
                "Each facility must contain 1 to 100 characters.");
        }

        if (!IsValidTime(dto.CheckInTime) || !IsValidTime(dto.CheckOutTime))
            throw new ArgumentException("Hotel times must use HH:mm format.");
    }

    private static bool IsValidTime(string? value) =>
        string.IsNullOrWhiteSpace(value) ||
        TimeOnly.TryParseExact(
            value,
            "HH:mm",
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out _);

}