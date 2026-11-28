using FluentAssertions;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Rezerv.Application.DTOs.Hotel;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Services;
using Rezerv.Domain.Entities;

namespace Rezerv.Tests;

public sealed class HotelImageServiceTests
{
    [Fact]
    public async Task AddImageAsync_SetsFirstImageAsPrimary()
    {
        var hotel = new Hotel
        {
            Id = Guid.NewGuid(),
            Name = "Image Hotel",
            Address = "1 Road",
            City = "City",
            Country = "Country"
        };
        var hotelRepository = new Mock<IHotelRepository>();
        hotelRepository.Setup(x => x.GetByIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);
        var fileStorage = new Mock<IFileStorageService>();
        fileStorage.Setup(x => x.SaveImageAsync(
                It.IsAny<Stream>(),
                It.IsAny<string>(),
                It.IsAny<string>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync("/uploads/hotel.png");
        var imageRepository = new Mock<IHotelImageRepository>();
        imageRepository.Setup(x => x.AddWithHotelAsync(
                It.IsAny<HotelImage>(),
                hotel,
                true,
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);
        var service = CreateService(imageRepository, hotelRepository, fileStorage);

        var result = await service.AddImageAsync(
            new CreateHotelImageDto { HotelId = hotel.Id, File = CreateImageFile() },
            Guid.NewGuid(),
            isAdmin: true);

        result.ImageUrl.Should().Be("/uploads/hotel.png");
        imageRepository.Verify(x => x.AddWithHotelAsync(
            It.Is<HotelImage>(image => image.HotelId == hotel.Id),
            hotel,
            true,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task SetPrimaryImageAsync_RejectsImageFromDifferentHotel()
    {
        var hotelId = Guid.NewGuid();
        var image = new HotelImage
        {
            Id = Guid.NewGuid(),
            HotelId = Guid.NewGuid(),
            ImageUrl = "/uploads/other.jpg"
        };
        var hotel = new Hotel
        {
            Id = hotelId,
            Name = "Hotel",
            Address = "1 Road",
            City = "City",
            Country = "Country"
        };
        var hotelRepository = new Mock<IHotelRepository>();
        hotelRepository.Setup(x => x.GetByIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);
        var imageRepository = new Mock<IHotelImageRepository>();
        imageRepository.Setup(x => x.GetByIdAsync(
                image.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(image);
        var service = CreateService(
            imageRepository,
            hotelRepository,
            new Mock<IFileStorageService>());

        var action = () => service.SetPrimaryImageAsync(
            hotelId,
            image.Id,
            Guid.NewGuid(),
            isAdmin: true);

        await action.Should().ThrowAsync<ArgumentException>()
            .WithMessage("*Image not found*");
        hotelRepository.Verify(x => x.UpdateAsync(
            It.IsAny<Hotel>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task SetPrimaryImageAsync_RejectsNonexistentImage()
    {
        var hotel = new Hotel
        {
            Id = Guid.NewGuid(),
            Name = "Hotel",
            Address = "1 Road",
            City = "City",
            Country = "Country"
        };
        var hotels = new Mock<IHotelRepository>();
        hotels.Setup(x => x.GetByIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);
        var images = new Mock<IHotelImageRepository>();
        images.Setup(x => x.GetByIdAsync(
                It.IsAny<Guid>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((HotelImage?)null);
        var service = CreateService(
            images,
            hotels,
            new Mock<IFileStorageService>());

        var action = () => service.SetPrimaryImageAsync(
            hotel.Id,
            Guid.NewGuid(),
            Guid.NewGuid(),
            isAdmin: true);

        await action.Should().ThrowAsync<ArgumentException>()
            .WithMessage("*Image not found*");
        hotels.Verify(x => x.UpdateAsync(
            It.IsAny<Hotel>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task SetPrimaryImageAsync_UpdatesHotelPrimaryImageReference()
    {
        var image = new HotelImage
        {
            Id = Guid.NewGuid(),
            HotelId = Guid.NewGuid(),
            ImageUrl = "/uploads/primary.jpg"
        };
        var hotel = new Hotel
        {
            Id = image.HotelId,
            Name = "Hotel",
            Address = "1 Road",
            City = "City",
            Country = "Country"
        };
        var hotels = new Mock<IHotelRepository>();
        hotels.Setup(x => x.GetByIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);
        var images = new Mock<IHotelImageRepository>();
        images.Setup(x => x.GetByIdAsync(
                image.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(image);
        var service = CreateService(
            images,
            hotels,
            new Mock<IFileStorageService>());

        await service.SetPrimaryImageAsync(
            hotel.Id,
            image.Id,
            Guid.NewGuid(),
            isAdmin: true);

        hotel.PrimaryImageId.Should().Be(image.Id);
        hotels.Verify(x => x.UpdateAsync(
            hotel,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task DeleteImageAsync_RemovesMetadataAndStoredFile()
    {
        var image = new HotelImage
        {
            Id = Guid.NewGuid(),
            HotelId = Guid.NewGuid(),
            ImageUrl = "/uploads/photo.jpg"
        };
        var hotel = new Hotel
        {
            Id = image.HotelId,
            Name = "Hotel",
            Address = "1 Road",
            City = "City",
            Country = "Country"
        };
        var hotels = new Mock<IHotelRepository>();
        hotels.Setup(x => x.GetByIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);
        var images = new Mock<IHotelImageRepository>();
        images.Setup(x => x.GetByIdAsync(
                image.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(image);
        images.Setup(x => x.DeleteWithHotelAsync(
                image,
                hotel,
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);
        var storage = new Mock<IFileStorageService>();
        storage.Setup(x => x.DeleteImageAsync(
                image.ImageUrl,
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);
        var service = CreateService(images, hotels, storage);

        await service.DeleteImageAsync(
            hotel.Id,
            image.Id,
            Guid.NewGuid(),
            isAdmin: true);

        images.Verify(x => x.DeleteWithHotelAsync(
            image,
            hotel,
            It.IsAny<CancellationToken>()), Times.Once);
        storage.Verify(x => x.DeleteImageAsync(
            image.ImageUrl,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task DeleteImageAsync_RejectsNonexistentImage()
    {
        var hotel = new Hotel
        {
            Id = Guid.NewGuid(),
            Name = "Hotel",
            Address = "1 Road",
            City = "City",
            Country = "Country"
        };
        var hotels = new Mock<IHotelRepository>();
        hotels.Setup(x => x.GetByIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);
        var images = new Mock<IHotelImageRepository>();
        images.Setup(x => x.GetByIdAsync(
                It.IsAny<Guid>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((HotelImage?)null);
        var storage = new Mock<IFileStorageService>();
        var service = CreateService(images, hotels, storage);

        var action = () => service.DeleteImageAsync(
            hotel.Id,
            Guid.NewGuid(),
            Guid.NewGuid(),
            isAdmin: true);

        await action.Should().ThrowAsync<ArgumentException>()
            .WithMessage("*Image not found*");
        images.Verify(x => x.DeleteWithHotelAsync(
            It.IsAny<HotelImage>(),
            It.IsAny<Hotel>(),
            It.IsAny<CancellationToken>()), Times.Never);
        storage.Verify(x => x.DeleteImageAsync(
            It.IsAny<string>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    private static HotelImageService CreateService(
        Mock<IHotelImageRepository> images,
        Mock<IHotelRepository> hotels,
        Mock<IFileStorageService> storage)
    {
        return new HotelImageService(
            images.Object,
            hotels.Object,
            new Mock<IHotelManagerRepository>().Object,
            storage.Object,
            NullLogger<HotelImageService>.Instance);
    }

    private static IFormFile CreateImageFile()
    {
        var stream = new MemoryStream(new byte[] { 1, 2, 3 });
        return new FormFile(stream, 0, stream.Length, "File", "hotel.png")
        {
            Headers = new HeaderDictionary(),
            ContentType = "image/png"
        };
    }
}
