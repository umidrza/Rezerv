using FluentAssertions;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Moq;
using Rezerv.Application.DTOs.RoomType;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Services;
using Rezerv.Domain.Entities;
using Rezerv.Infrastructure.Data;

namespace Rezerv.Tests;

public sealed class RoomTypeWizardServiceTests
{
    [Fact]
    public void ApplicationModel_ContainsWizardEntitiesAndMigration()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseSqlite("Data Source=:memory:")
            .Options;
        using var context = new ApplicationDbContext(options);

        context.Model.FindEntityType(typeof(RoomTypeBed)).Should().NotBeNull();
        context.Model.FindEntityType(typeof(RoomTypeAmenity)).Should().NotBeNull();
        context.Model.FindEntityType(typeof(RoomTypeImage)).Should().NotBeNull();
        context.Database.GetMigrations()
            .Should().Contain("20261227201200_AddRoomTypeWizardData");
    }

    [Fact]
    public async Task CreateRoomTypeWizardAsync_PersistsProfileAndSkipsExistingRoomNumbers()
    {
        var hotel = CreateHotel();
        var hotelRepository = new Mock<IHotelRepository>();
        hotelRepository.Setup(repository => repository.GetByIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);

        RoomType? savedRoomType = null;
        var roomTypeRepository = new Mock<IRoomTypeRepository>();
        roomTypeRepository.Setup(repository => repository.GetRoomNumbersByHotelIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(["DK-01"]);
        roomTypeRepository.Setup(repository => repository.AddAsync(
                It.IsAny<RoomType>(),
                It.IsAny<CancellationToken>()))
            .Callback<RoomType, CancellationToken>((roomType, _) => savedRoomType = roomType)
            .Returns(Task.CompletedTask);

        var storage = new Mock<IFileStorageService>();
        storage.Setup(service => service.SaveImageAsync(
                It.IsAny<Stream>(),
                "room.png",
                "image/png",
                It.IsAny<CancellationToken>(),
                "room-types"))
            .ReturnsAsync("/uploads/room-types/room.png");

        var service = new RoomTypeService(
            roomTypeRepository.Object,
            hotelRepository.Object,
            new Mock<IHotelManagerRepository>().Object,
            fileStorageService: storage.Object);

        var result = await service.CreateRoomTypeWizardAsync(
            CreateWizardDto(hotel.Id, [CreateImage()]),
            Guid.NewGuid(),
            isAdmin: true);

        result.Capacity.Should().Be(3);
        result.MaximumAdults.Should().Be(2);
        result.MaximumChildren.Should().Be(1);
        result.RoomSizeSquareMeters.Should().Be(32.5m);
        result.ImageUrl.Should().Be("/uploads/room-types/room.png");
        savedRoomType.Should().NotBeNull();
        savedRoomType!.Rooms.Select(room => room.RoomNumber)
            .Should().Equal("DK-02", "DK-03");
        savedRoomType.Rooms.Should().OnlyContain(room =>
            room.Floor == 4 && room.IsActive);
        savedRoomType.Beds.Should().ContainSingle()
            .Which.Should().BeEquivalentTo(new
            {
                BedType = "King",
                Quantity = 1
            });
        savedRoomType.Amenities.Select(amenity => amenity.Name)
            .Should().Equal("Free Wi-Fi");
    }

    [Fact]
    public async Task CreateRoomTypeWizardAsync_CleansUploadedImagesWhenPersistenceFails()
    {
        var hotel = CreateHotel();
        var hotelRepository = new Mock<IHotelRepository>();
        hotelRepository.Setup(repository => repository.GetByIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);

        var roomTypeRepository = new Mock<IRoomTypeRepository>();
        roomTypeRepository.Setup(repository => repository.GetRoomNumbersByHotelIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        roomTypeRepository.Setup(repository => repository.AddAsync(
                It.IsAny<RoomType>(),
                It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("Database save failed."));

        var storage = new Mock<IFileStorageService>();
        storage.Setup(service => service.SaveImageAsync(
                It.IsAny<Stream>(),
                "room.png",
                "image/png",
                It.IsAny<CancellationToken>(),
                "room-types"))
            .ReturnsAsync("/uploads/room-types/room.png");

        var service = new RoomTypeService(
            roomTypeRepository.Object,
            hotelRepository.Object,
            new Mock<IHotelManagerRepository>().Object,
            fileStorageService: storage.Object);

        var act = () => service.CreateRoomTypeWizardAsync(
            CreateWizardDto(hotel.Id, [CreateImage()]),
            Guid.NewGuid(),
            isAdmin: true);

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("Database save failed.");
        storage.Verify(storageService => storageService.DeleteImageAsync(
            "/uploads/room-types/room.png",
            It.IsAny<CancellationToken>()), Times.Once);
    }

    private static CreateRoomTypeWizardDto CreateWizardDto(
        Guid hotelId,
        List<IFormFile>? images = null)
    {
        return new CreateRoomTypeWizardDto
        {
            HotelId = hotelId,
            Name = "Deluxe King",
            Description = "A large guest room",
            RoomSizeSquareMeters = 32.5m,
            NumberOfPhysicalRooms = 2,
            MaximumAdults = 2,
            MaximumChildren = 1,
            RoomNumberPrefix = "DK",
            Floor = 4,
            Beds = [new RoomTypeBedInputDto { BedType = "King", Quantity = 1 }],
            Amenities = ["Free Wi-Fi", "free wi-fi"],
            PricePerNight = 180m,
            Images = images ?? []
        };
    }

    private static FormFile CreateImage()
    {
        var stream = new MemoryStream([0x01]);
        return new FormFile(stream, 0, stream.Length, "Images", "room.png")
        {
            Headers = new HeaderDictionary(),
            ContentType = "image/png"
        };
    }

    private static Hotel CreateHotel() => new()
    {
        Id = Guid.NewGuid(),
        Name = "Rezerv Hotel",
        Address = "1 Hotel Road",
        City = "City",
        Country = "Country"
    };
}
