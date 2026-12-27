using System.Text.Json;
using FluentAssertions;
using Microsoft.AspNetCore.Http;
using Moq;
using Rezerv.Application.DTOs.HotelRegistration;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Services;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;

namespace Rezerv.Tests;

public sealed class HotelRegistrationServiceTests
{
    [Fact]
    public async Task SaveDraftAsync_CreatesManagerScopedDraftWithoutPublishingHotel()
    {
        var repository = new Mock<IHotelRegistrationRepository>();
        HotelRegistration? savedRegistration = null;
        repository.Setup(x => x.AddAsync(
                It.IsAny<HotelRegistration>(),
                It.IsAny<CancellationToken>()))
            .Callback<HotelRegistration, CancellationToken>(
                (registration, _) => savedRegistration = registration)
            .Returns(Task.CompletedTask);
        var service = new HotelRegistrationService(
            repository.Object,
            new Mock<IFileStorageService>().Object);

        var result = await service.SaveDraftAsync(
            Guid.NewGuid(),
            null,
            new HotelRegistrationDataDto
            {
                Name = "Baku Pearl",
                HotelType = "Luxury Resort",
                StarRating = 5
            });

        result.Status.Should().Be(nameof(HotelRegistrationStatus.Draft));
        result.HotelId.Should().BeNull();
        savedRegistration.Should().NotBeNull();
        savedRegistration!.ManagerId.Should().Be(result.ManagerId);
        savedRegistration.HotelId.Should().BeNull();
        savedRegistration.Status.Should().Be(HotelRegistrationStatus.Draft);
    }

    [Fact]
    public async Task SubmitForReviewAsync_RejectsIncompleteDataWithoutChangingStatus()
    {
        var registration = new HotelRegistration
        {
            Id = Guid.NewGuid(),
            ManagerId = Guid.NewGuid(),
            Status = HotelRegistrationStatus.Draft,
            DraftDataJson = JsonSerializer.Serialize(
                new HotelRegistrationDataDto { Name = "Incomplete" },
                new JsonSerializerOptions(JsonSerializerDefaults.Web))
        };
        var repository = new Mock<IHotelRegistrationRepository>();
        repository.Setup(x => x.GetByIdForManagerAsync(
                registration.Id,
                registration.ManagerId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(registration);
        var service = new HotelRegistrationService(
            repository.Object,
            new Mock<IFileStorageService>().Object);

        var action = () => service.SubmitForReviewAsync(
            registration.ManagerId,
            registration.Id);

        await action.Should().ThrowAsync<ArgumentException>()
            .WithMessage("Hotel type is required.");
        registration.Status.Should().Be(HotelRegistrationStatus.Draft);
        repository.Verify(x => x.UpdateAsync(
            It.IsAny<HotelRegistration>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task ApproveAsync_CreatesHotelAndAssignsItToTheSubmittingManager()
    {
        var registration = new HotelRegistration
        {
            Id = Guid.NewGuid(),
            ManagerId = Guid.NewGuid(),
            Status = HotelRegistrationStatus.PendingReview,
            DraftDataJson = JsonSerializer.Serialize(
                ValidRegistrationData(),
                new JsonSerializerOptions(JsonSerializerDefaults.Web))
        };
        var repository = new Mock<IHotelRegistrationRepository>();
        repository.Setup(x => x.GetByIdAsync(
                registration.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(registration);
        Hotel? approvedHotel = null;
        HotelManager? hotelManager = null;
        repository.Setup(x => x.ApproveAsync(
                registration,
                It.IsAny<Hotel>(),
                It.IsAny<HotelManager>(),
                It.IsAny<CancellationToken>()))
            .Callback<HotelRegistration, Hotel, HotelManager, CancellationToken>(
                (_, hotel, manager, _) =>
                {
                    approvedHotel = hotel;
                    hotelManager = manager;
                })
            .Returns(Task.CompletedTask);
        var service = new HotelRegistrationService(
            repository.Object,
            new Mock<IFileStorageService>().Object);

        var result = await service.ApproveAsync(registration.Id);

        result.Status.Should().Be(nameof(HotelRegistrationStatus.Approved));
        result.HotelId.Should().NotBeNull();
        approvedHotel.Should().NotBeNull();
        approvedHotel!.Name.Should().Be("Baku Pearl");
        approvedHotel.IsActive.Should().BeTrue();
        approvedHotel.Images.Should().ContainSingle()
            .Which.ImageUrl.Should().Be("https://images.example/hotel.jpg");
        hotelManager.Should().NotBeNull();
        hotelManager!.UserId.Should().Be(registration.ManagerId);
        hotelManager.HotelId.Should().Be(approvedHotel.Id);
    }

    [Fact]
    public async Task RejectedRegistration_CanBeEditedAndReturnedToDraft()
    {
        var registration = new HotelRegistration
        {
            Id = Guid.NewGuid(),
            ManagerId = Guid.NewGuid(),
            Status = HotelRegistrationStatus.PendingReview,
            DraftDataJson = "{}"
        };
        var repository = new Mock<IHotelRegistrationRepository>();
        repository.Setup(x => x.GetByIdAsync(
                registration.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(registration);
        repository.Setup(x => x.GetByIdForManagerAsync(
                registration.Id,
                registration.ManagerId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(registration);
        repository.Setup(x => x.UpdateAsync(
                registration,
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);
        var service = new HotelRegistrationService(
            repository.Object,
            new Mock<IFileStorageService>().Object);

        var rejected = await service.RejectAsync(
            registration.Id,
            "Please correct the contact details.");
        var edited = await service.SaveDraftAsync(
            registration.ManagerId,
            registration.Id,
            new HotelRegistrationDataDto
            {
                Name = "Updated name"
            });

        rejected.Status.Should().Be(nameof(HotelRegistrationStatus.Rejected));
        rejected.AdminNotes.Should().Be("Please correct the contact details.");
        edited.Status.Should().Be(nameof(HotelRegistrationStatus.Draft));
        edited.AdminNotes.Should().BeNull();
        edited.Data.Name.Should().Be("Updated name");
        repository.Verify(x => x.UpdateAsync(
            registration,
            It.IsAny<CancellationToken>()), Times.Exactly(2));
    }

    [Fact]
    public async Task UploadImageAsync_StoresImageAndPersistsItInOwnedDraft()
    {
        var managerId = Guid.NewGuid();
        var registration = new HotelRegistration
        {
            Id = Guid.NewGuid(),
            ManagerId = managerId,
            Status = HotelRegistrationStatus.Draft,
            DraftDataJson = JsonSerializer.Serialize(
                new HotelRegistrationDataDto { Name = "Baku Pearl" },
                new JsonSerializerOptions(JsonSerializerDefaults.Web))
        };
        var repository = new Mock<IHotelRegistrationRepository>();
        repository.Setup(x => x.GetByIdForManagerAsync(
                registration.Id,
                managerId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(registration);
        repository.Setup(x => x.UpdateAsync(
                registration,
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);
        var file = new Mock<IFormFile>();
        file.Setup(x => x.Length).Returns(128);
        file.Setup(x => x.FileName).Returns("hotel.png");
        file.Setup(x => x.ContentType).Returns("image/png");
        file.Setup(x => x.OpenReadStream()).Returns(new MemoryStream([1, 2, 3]));
        var imageUrl = "/uploads/hotels/0123456789abcdef0123456789abcdef.png";
        var fileStorage = new Mock<IFileStorageService>();
        fileStorage.Setup(x => x.SaveImageAsync(
                It.IsAny<Stream>(),
                "hotel.png",
                "image/png",
                It.IsAny<CancellationToken>(),
                It.IsAny<string>()))
            .ReturnsAsync(imageUrl);
        var service = new HotelRegistrationService(
            repository.Object,
            fileStorage.Object);

        var result = await service.UploadImageAsync(
            managerId,
            registration.Id,
            file.Object);

        result.ImageUrl.Should().Be(imageUrl);
        JsonSerializer.Deserialize<HotelRegistrationDataDto>(
                registration.DraftDataJson,
                new JsonSerializerOptions(JsonSerializerDefaults.Web))!
            .ImageUrls.Should().ContainSingle().Which.Should().Be(imageUrl);
        repository.Verify(x => x.UpdateAsync(
            registration,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task SubmitForReviewAsync_AcceptsAnUploadedHotelImagePath()
    {
        var imageUrl = "/uploads/hotels/0123456789abcdef0123456789abcdef.png";
        var registration = new HotelRegistration
        {
            Id = Guid.NewGuid(),
            ManagerId = Guid.NewGuid(),
            Status = HotelRegistrationStatus.Draft,
            DraftDataJson = JsonSerializer.Serialize(
                ValidRegistrationData() with { ImageUrls = [imageUrl] },
                new JsonSerializerOptions(JsonSerializerDefaults.Web))
        };
        var repository = new Mock<IHotelRegistrationRepository>();
        repository.Setup(x => x.GetByIdForManagerAsync(
                registration.Id,
                registration.ManagerId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(registration);
        repository.Setup(x => x.UpdateAsync(
                registration,
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);
        var service = new HotelRegistrationService(
            repository.Object,
            new Mock<IFileStorageService>().Object);

        var result = await service.SubmitForReviewAsync(
            registration.ManagerId,
            registration.Id);

        result.Status.Should().Be(nameof(HotelRegistrationStatus.PendingReview));
        result.Data.ImageUrls.Should().ContainSingle().Which.Should().Be(imageUrl);
    }

    private static HotelRegistrationDataDto ValidRegistrationData() => new()
    {
        Name = "Baku Pearl",
        Description = "A waterfront property.",
        HotelType = "Luxury Resort",
        StarRating = 5,
        ContactEmail = "reservations@example.com",
        ContactPhone = "+994 12 404 8800",
        Address = "1 Caspian Avenue",
        City = "Baku",
        Country = "Azerbaijan",
        Facilities = ["Wi-Fi"],
        CheckInTime = "15:00",
        CheckOutTime = "11:00",
        CancellationPolicy = "Flexible",
        ImageUrls = ["https://images.example/hotel.jpg"]
    };
}
