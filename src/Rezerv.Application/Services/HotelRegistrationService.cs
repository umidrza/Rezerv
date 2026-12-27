using System.ComponentModel.DataAnnotations;
using System.Globalization;
using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Rezerv.Application.Constants;
using Rezerv.Application.DTOs.HotelRegistration;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Validation;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;

namespace Rezerv.Application.Services;

public sealed class HotelRegistrationService : IHotelRegistrationService
{
    private static readonly JsonSerializerOptions JsonOptions =
        new(JsonSerializerDefaults.Web);

    private readonly IHotelRegistrationRepository _repository;
    private readonly IFileStorageService _fileStorageService;

    public HotelRegistrationService(
        IHotelRegistrationRepository repository,
        IFileStorageService fileStorageService)
    {
        _repository = repository;
        _fileStorageService = fileStorageService;
    }

    public async Task<HotelRegistrationDto> SaveDraftAsync(
        Guid managerId,
        Guid? registrationId,
        HotelRegistrationDataDto data,
        CancellationToken cancellationToken = default)
    {
        ValidateDraftCollections(data);
        var normalizedData = Normalize(data);
        var now = DateTimeOffset.UtcNow;

        if (registrationId is null)
        {
            var registration = new HotelRegistration
            {
                Id = Guid.NewGuid(),
                ManagerId = managerId,
                Status = HotelRegistrationStatus.Draft,
                DraftDataJson = Serialize(normalizedData),
                CreatedAt = now,
                UpdatedAt = now
            };

            await _repository.AddAsync(registration, cancellationToken);
            return Map(registration);
        }

        var existing = await _repository.GetByIdForManagerAsync(
            registrationId.Value,
            managerId,
            cancellationToken);
        if (existing is null)
            throw new KeyNotFoundException("Hotel registration not found.");

        if (existing.Status is not HotelRegistrationStatus.Draft and
            not HotelRegistrationStatus.Rejected)
        {
            throw new InvalidOperationException(
                "Only draft or rejected registrations can be edited.");
        }

        existing.Status = HotelRegistrationStatus.Draft;
        existing.DraftDataJson = Serialize(normalizedData);
        existing.AdminNotes = null;
        existing.UpdatedAt = now;
        await _repository.UpdateAsync(existing, cancellationToken);
        return Map(existing);
    }

    public async Task<IReadOnlyList<HotelRegistrationDto>> GetMineAsync(
        Guid managerId,
        CancellationToken cancellationToken = default)
    {
        var registrations = await _repository.GetByManagerIdAsync(
            managerId,
            cancellationToken);
        return registrations.Select(Map).ToList();
    }

    public async Task<HotelRegistrationDto> GetMineByIdAsync(
        Guid managerId,
        Guid registrationId,
        CancellationToken cancellationToken = default)
    {
        var registration = await _repository.GetByIdForManagerAsync(
            registrationId,
            managerId,
            cancellationToken);
        return registration is null
            ? throw new KeyNotFoundException("Hotel registration not found.")
            : Map(registration);
    }

    public async Task<HotelRegistrationImageDto> UploadImageAsync(
        Guid managerId,
        Guid registrationId,
        IFormFile file,
        CancellationToken cancellationToken = default)
    {
        var registration = await _repository.GetByIdForManagerAsync(
            registrationId,
            managerId,
            cancellationToken);
        if (registration is null)
            throw new KeyNotFoundException("Hotel registration not found.");

        if (registration.Status is not HotelRegistrationStatus.Draft and
            not HotelRegistrationStatus.Rejected)
        {
            throw new InvalidOperationException(
                "Only draft or rejected registrations can be edited.");
        }

        if (file is null || file.Length == 0)
            throw new ArgumentException("Image file is required.");
        if (file.Length > ImageUploadLimits.MaxFileSizeBytes)
            throw new ArgumentException("Image size cannot exceed 5 MB.");

        var data = Deserialize(registration.DraftDataJson);
        var imageUrls = data.ImageUrls ?? [];
        if (imageUrls.Count >= 10)
            throw new ArgumentException("A registration can include up to 10 images.");

        await using var stream = file.OpenReadStream();
        var imageUrl = await _fileStorageService.SaveImageAsync(
            stream,
            file.FileName,
            file.ContentType,
            cancellationToken);

        registration.DraftDataJson = Serialize(data with
        {
            ImageUrls = imageUrls.Append(imageUrl).ToArray()
        });
        registration.UpdatedAt = DateTimeOffset.UtcNow;
        await _repository.UpdateAsync(registration, cancellationToken);

        return new HotelRegistrationImageDto(imageUrl);
    }

    public async Task<HotelRegistrationDto> SubmitForReviewAsync(
        Guid managerId,
        Guid registrationId,
        CancellationToken cancellationToken = default)
    {
        var registration = await _repository.GetByIdForManagerAsync(
            registrationId,
            managerId,
            cancellationToken);
        if (registration is null)
            throw new KeyNotFoundException("Hotel registration not found.");

        if (registration.Status is not HotelRegistrationStatus.Draft and
            not HotelRegistrationStatus.Rejected)
        {
            throw new InvalidOperationException(
                "Only draft or rejected registrations can be submitted.");
        }

        var data = Deserialize(registration.DraftDataJson);
        ValidateForSubmission(data);
        registration.Status = HotelRegistrationStatus.PendingReview;
        registration.AdminNotes = null;
        registration.UpdatedAt = DateTimeOffset.UtcNow;
        await _repository.UpdateAsync(registration, cancellationToken);
        return Map(registration, data);
    }

    public async Task<IReadOnlyList<HotelRegistrationDto>> GetPendingAsync(
        CancellationToken cancellationToken = default)
    {
        var registrations = await _repository.GetPendingAsync(cancellationToken);
        return registrations.Select(Map).ToList();
    }

    public async Task<HotelRegistrationDto> ApproveAsync(
        Guid registrationId,
        CancellationToken cancellationToken = default)
    {
        var registration = await _repository.GetByIdAsync(
            registrationId,
            cancellationToken);
        if (registration is null)
            throw new KeyNotFoundException("Hotel registration not found.");

        EnsurePending(registration);
        var data = Deserialize(registration.DraftDataJson);
        ValidateForSubmission(data);

        var hotel = new Hotel
        {
            Id = Guid.NewGuid(),
            Name = data.Name!,
            Description = data.Description ?? string.Empty,
            Address = data.Address!,
            City = data.City!,
            Country = data.Country!,
            StarRating = data.StarRating!.Value,
            HotelType = data.HotelType!,
            ContactEmail = data.ContactEmail!,
            ContactPhone = data.ContactPhone!,
            CheckInTime = data.CheckInTime!,
            CheckOutTime = data.CheckOutTime!,
            CancellationPolicy = data.CancellationPolicy!,
            HouseRules = data.HouseRules ?? string.Empty,
            SeoTitle = data.Name!,
            SeoDescription = data.Description ?? string.Empty,
            IsActive = true
        };

        foreach (var facilityName in data.Facilities ?? [])
        {
            hotel.Facilities.Add(new HotelFacility
            {
                Id = Guid.NewGuid(),
                HotelId = hotel.Id,
                Name = facilityName
            });
        }

        foreach (var imageUrl in data.ImageUrls ?? [])
        {
            var image = new HotelImage
            {
                Id = Guid.NewGuid(),
                HotelId = hotel.Id,
                ImageUrl = imageUrl
            };
            hotel.Images.Add(image);
        }

        var manager = new HotelManager
        {
            Id = Guid.NewGuid(),
            UserId = registration.ManagerId,
            HotelId = hotel.Id,
            Hotel = hotel
        };

        registration.Status = HotelRegistrationStatus.Approved;
        registration.HotelId = hotel.Id;
        registration.AdminNotes = null;
        registration.UpdatedAt = DateTimeOffset.UtcNow;
        await _repository.ApproveAsync(
            registration,
            hotel,
            manager,
            cancellationToken);
        return Map(registration, data);
    }

    public async Task<HotelRegistrationDto> RejectAsync(
        Guid registrationId,
        string reason,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(reason))
            throw new ArgumentException("A rejection reason is required.");
        if (reason.Length > 2000)
            throw new ArgumentException("The rejection reason is too long.");

        var registration = await _repository.GetByIdAsync(
            registrationId,
            cancellationToken);
        if (registration is null)
            throw new KeyNotFoundException("Hotel registration not found.");

        EnsurePending(registration);
        registration.Status = HotelRegistrationStatus.Rejected;
        registration.AdminNotes = reason.Trim();
        registration.UpdatedAt = DateTimeOffset.UtcNow;
        await _repository.UpdateAsync(registration, cancellationToken);
        return Map(registration);
    }

    private static void EnsurePending(HotelRegistration registration)
    {
        if (registration.Status != HotelRegistrationStatus.PendingReview)
        {
            throw new InvalidOperationException(
                "Only registrations pending review can be approved or rejected.");
        }
    }

    private static void ValidateDraftCollections(HotelRegistrationDataDto data)
    {
        if (data.Facilities?.Count > 30)
            throw new ArgumentException("A registration can include up to 30 facilities.");
        if (data.ImageUrls?.Count > 10)
            throw new ArgumentException("A registration can include up to 10 images.");
        if (data.Facilities?.Any(
                facility => string.IsNullOrWhiteSpace(facility) ||
                    facility.Length > 100) == true)
        {
            throw new ArgumentException("Each facility must contain 1 to 100 characters.");
        }
        if (data.ImageUrls?.Any(
                imageUrl => string.IsNullOrWhiteSpace(imageUrl) ||
                    imageUrl.Length > 2048) == true)
        {
            throw new ArgumentException("Each image URL must contain 1 to 2048 characters.");
        }
    }

    private static void ValidateForSubmission(HotelRegistrationDataDto data)
    {
        Require(data.Name, "Hotel name is required.");
        HotelValidation.ValidateName(data.Name!);
        Require(data.HotelType, "Hotel type is required.");
        Require(data.ContactEmail, "Contact email is required.");
        if (!new EmailAddressAttribute().IsValid(data.ContactEmail))
            throw new ArgumentException("Contact email is invalid.");
        Require(data.ContactPhone, "Contact phone is required.");
        if (!new PhoneAttribute().IsValid(data.ContactPhone))
            throw new ArgumentException("Contact phone is invalid.");
        Require(data.Address, "Address is required.");
        Require(data.City, "City is required.");
        Require(data.Country, "Country is required.");
        if (data.StarRating is null)
            throw new ArgumentException("Star classification is required.");
        HotelValidation.ValidateStarRating(data.StarRating.Value);

        if (!IsValidTime(data.CheckInTime) || !IsValidTime(data.CheckOutTime))
            throw new ArgumentException("Valid check-in and check-out times are required.");
        if (string.IsNullOrWhiteSpace(data.CancellationPolicy))
            throw new ArgumentException("A cancellation policy is required.");

        ValidateDraftCollections(data);
        foreach (var imageUrl in data.ImageUrls ?? [])
        {
            if (IsStoredHotelImageUrl(imageUrl))
                continue;

            var imageUrlError = HotelValidation.GetPrimaryImageUrlError(imageUrl);
            if (imageUrlError is not null)
                throw new ArgumentException(imageUrlError);
        }
    }

    private static bool IsValidTime(string? value) =>
        TimeOnly.TryParseExact(
            value,
            "HH:mm",
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out _);

    private static bool IsStoredHotelImageUrl(string imageUrl)
    {
        const string prefix = "/uploads/hotels/";
        if (!imageUrl.StartsWith(prefix, StringComparison.OrdinalIgnoreCase))
            return false;

        var fileName = imageUrl[prefix.Length..];
        var extension = Path.GetExtension(fileName);
        return Guid.TryParseExact(Path.GetFileNameWithoutExtension(fileName), "N", out _) &&
            extension is ".jpg" or ".jpeg" or ".png" or ".webp";
    }

    private static void Require(string? value, string message)
    {
        if (string.IsNullOrWhiteSpace(value))
            throw new ArgumentException(message);
    }

    private static HotelRegistrationDataDto Normalize(
        HotelRegistrationDataDto data) =>
        data with
        {
            Name = Clean(data.Name),
            Description = Clean(data.Description),
            HotelType = Clean(data.HotelType),
            ContactEmail = Clean(data.ContactEmail),
            ContactPhone = Clean(data.ContactPhone),
            Address = Clean(data.Address),
            City = Clean(data.City),
            Country = Clean(data.Country),
            CheckInTime = Clean(data.CheckInTime),
            CheckOutTime = Clean(data.CheckOutTime),
            CancellationPolicy = Clean(data.CancellationPolicy),
            HouseRules = Clean(data.HouseRules),
            Facilities = NormalizeList(data.Facilities),
            ImageUrls = NormalizeList(data.ImageUrls)
        };

    private static string? Clean(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static IReadOnlyList<string> NormalizeList(
        IReadOnlyList<string>? values) =>
        values?
            .Where(value => !string.IsNullOrWhiteSpace(value))
            .Select(value => value.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToArray()
        ?? [];

    private static string Serialize(HotelRegistrationDataDto data) =>
        JsonSerializer.Serialize(data, JsonOptions);

    private static HotelRegistrationDataDto Deserialize(string json) =>
        JsonSerializer.Deserialize<HotelRegistrationDataDto>(json, JsonOptions)
        ?? throw new InvalidOperationException(
            "Saved hotel registration data is invalid.");

    private static HotelRegistrationDto Map(HotelRegistration registration) =>
        Map(registration, Deserialize(registration.DraftDataJson));

    private static HotelRegistrationDto Map(
        HotelRegistration registration,
        HotelRegistrationDataDto data) =>
        new(
            registration.Id,
            registration.ManagerId,
            registration.HotelId,
            registration.Status.ToString(),
            registration.AdminNotes,
            registration.CreatedAt,
            registration.UpdatedAt,
            data);
}
