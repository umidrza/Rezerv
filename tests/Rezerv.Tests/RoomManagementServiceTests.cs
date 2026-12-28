using FluentAssertions;
using Moq;
using Rezerv.Application.DTOs.Room;
using Rezerv.Application.DTOs.RoomType;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Services;
using Rezerv.Domain.Entities;

namespace Rezerv.Tests;

public sealed class RoomManagementServiceTests
{
    [Fact]
    public async Task CreateRoomAsync_PersistsRoomForAuthorizedManager()
    {
        var roomRepository = new Mock<IRoomManagementRepository>();
        var roomTypeRepository = new Mock<IRoomTypeRepository>();
        var managerRepository = new Mock<IHotelManagerRepository>();
        var managerId = Guid.NewGuid();
        var roomType = CreateRoomType();
        roomTypeRepository.Setup(x => x.GetByIdAsync(
                roomType.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(roomType);
        managerRepository.Setup(x => x.IsManagerAssignedAsync(
                managerId,
                roomType.HotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);
        var service = new RoomManagementService(
            roomRepository.Object,
            roomTypeRepository.Object,
            managerRepository.Object);

        var result = await service.CreateRoomAsync(
            new CreateRoomDto
            {
                RoomTypeId = roomType.Id,
                RoomNumber = "401",
                Floor = 4
            },
            managerId,
            isAdmin: false);

        result.RoomNumber.Should().Be("401");
        result.Floor.Should().Be(4);
        result.IsActive.Should().BeTrue();
        roomRepository.Verify(x => x.AddAsync(
            It.Is<Room>(room =>
                room.RoomTypeId == roomType.Id &&
                room.RoomNumber == "401"),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Theory]
    [InlineData("", 1)]
    [InlineData("  ", 1)]
    [InlineData("101", -1)]
    public async Task CreateRoomAsync_RejectsInvalidRoomNumberOrFloor(
        string roomNumber,
        int floor)
    {
        var roomRepository = new Mock<IRoomManagementRepository>();
        var service = new RoomManagementService(
            roomRepository.Object,
            new Mock<IRoomTypeRepository>().Object,
            new Mock<IHotelManagerRepository>().Object);

        var action = () => service.CreateRoomAsync(
            new CreateRoomDto
            {
                RoomTypeId = Guid.NewGuid(),
                RoomNumber = roomNumber,
                Floor = floor
            },
            Guid.NewGuid(),
            isAdmin: true);

        await action.Should().ThrowAsync<ArgumentException>();
        roomRepository.Verify(x => x.AddAsync(
            It.IsAny<Room>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CreateRoomAsync_RejectsUnauthorizedUser()
    {
        var roomRepository = new Mock<IRoomManagementRepository>();
        var roomTypeRepository = new Mock<IRoomTypeRepository>();
        var managerRepository = new Mock<IHotelManagerRepository>();
        var roomType = CreateRoomType();
        roomTypeRepository.Setup(x => x.GetByIdAsync(
                roomType.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(roomType);
        managerRepository.Setup(x => x.IsManagerAssignedAsync(
                It.IsAny<Guid>(),
                roomType.HotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);
        var service = new RoomManagementService(
            roomRepository.Object,
            roomTypeRepository.Object,
            managerRepository.Object);

        var action = () => service.CreateRoomAsync(
            new CreateRoomDto
            {
                RoomTypeId = roomType.Id,
                RoomNumber = "101",
                Floor = 1
            },
            Guid.NewGuid(),
            isAdmin: false);

        await action.Should().ThrowAsync<UnauthorizedAccessException>();
        roomRepository.Verify(x => x.AddAsync(
            It.IsAny<Room>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task ToggleRoomStatusAsync_TogglesActiveFlag()
    {
        var room = new Room
        {
            Id = Guid.NewGuid(),
            RoomNumber = "101",
            RoomType = CreateRoomType(),
            IsActive = true
        };
        var roomRepository = new Mock<IRoomManagementRepository>();
        roomRepository.Setup(x => x.GetByIdAsync(
                room.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(room);
        var service = new RoomManagementService(
            roomRepository.Object,
            new Mock<IRoomTypeRepository>().Object,
            new Mock<IHotelManagerRepository>().Object);

        var result = await service.ToggleRoomStatusAsync(
            room.Id,
            Guid.NewGuid(),
            isAdmin: true);

        result.IsActive.Should().BeFalse();
        room.IsActive.Should().BeFalse();
        roomRepository.Verify(x => x.UpdateAsync(
            room,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task UpdateRoomAsync_UpdatesRoomNumberAndFloor()
    {
        var room = new Room
        {
            Id = Guid.NewGuid(),
            RoomNumber = "101",
            Floor = 1,
            RoomType = CreateRoomType()
        };
        var roomRepository = new Mock<IRoomManagementRepository>();
        roomRepository.Setup(x => x.GetByIdAsync(
                room.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(room);
        var service = new RoomManagementService(
            roomRepository.Object,
            new Mock<IRoomTypeRepository>().Object,
            new Mock<IHotelManagerRepository>().Object);

        var result = await service.UpdateRoomAsync(
            room.Id,
            new UpdateRoomDto { RoomNumber = "102", Floor = 2 },
            Guid.NewGuid(),
            isAdmin: true);

        result.RoomNumber.Should().Be("102");
        result.Floor.Should().Be(2);
        roomRepository.Verify(x => x.UpdateAsync(
            room,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CreateRoomTypeAsync_RejectsZeroCapacity()
    {
        var roomTypeRepository = new Mock<IRoomTypeRepository>();
        var service = new RoomTypeService(
            roomTypeRepository.Object,
            new Mock<IHotelRepository>().Object,
            new Mock<IHotelManagerRepository>().Object);

        var action = () => service.CreateRoomTypeAsync(
            new CreateRoomTypeDto
            {
                HotelId = Guid.NewGuid(),
                Name = "Standard",
                Capacity = 0,
                PricePerNight = 50
            },
            Guid.NewGuid(),
            isAdmin: true);

        await action.Should().ThrowAsync<ArgumentException>();
        roomTypeRepository.Verify(x => x.AddAsync(
            It.IsAny<RoomType>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CreateRoomTypeAsync_PersistsCapacityAndNightlyPrice()
    {
        var hotel = new Hotel
        {
            Id = Guid.NewGuid(),
            Name = "Hotel",
            Address = "1 Road",
            City = "City",
            Country = "Country"
        };
        var hotelRepository = new Mock<IHotelRepository>();
        hotelRepository.Setup(x => x.GetByIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);
        var roomTypeRepository = new Mock<IRoomTypeRepository>();
        var service = new RoomTypeService(
            roomTypeRepository.Object,
            hotelRepository.Object,
            new Mock<IHotelManagerRepository>().Object);

        var result = await service.CreateRoomTypeAsync(
            new CreateRoomTypeDto
            {
                HotelId = hotel.Id,
                Name = "Family",
                Capacity = 4,
                PricePerNight = 175.50m
            },
            Guid.NewGuid(),
            isAdmin: true);

        result.Capacity.Should().Be(4);
        result.PricePerNight.Should().Be(175.50m);
        roomTypeRepository.Verify(x => x.AddAsync(
            It.Is<RoomType>(roomType =>
                roomType.HotelId == hotel.Id &&
                roomType.Capacity == 4 &&
                roomType.PricePerNight == 175.50m),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task UpdateRoomTypeAsync_UpdatesDetailsForAssignedManager()
    {
        var roomType = CreateRoomType();
        var userId = Guid.NewGuid();
        var roomTypeRepository = new Mock<IRoomTypeRepository>();
        roomTypeRepository.Setup(x => x.GetByIdWithInventoryAsync(
                roomType.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(roomType);
        var managerRepository = new Mock<IHotelManagerRepository>();
        managerRepository.Setup(x => x.IsManagerAssignedAsync(
                userId,
                roomType.HotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);
        var service = new RoomTypeService(
            roomTypeRepository.Object,
            new Mock<IHotelRepository>().Object,
            managerRepository.Object);

        var result = await service.UpdateRoomTypeAsync(
            roomType.Id,
            new UpdateRoomTypeDto
            {
                Name = " Executive Suite ",
                Description = "Corner suite",
                Capacity = 4,
                PricePerNight = 420,
                RoomSizeSquareMeters = 58,
                MaximumAdults = 3,
                MaximumChildren = 1,
                Beds =
                [
                    new RoomTypeBedInputDto { BedType = "King", Quantity = 1 },
                ],
                Amenities = ["Free Wi-Fi", "Air conditioning"],
            },
            userId,
            isAdmin: false);

        result.Should().NotBeNull();
        result!.Name.Should().Be("Executive Suite");
        result.Description.Should().Be("Corner suite");
        result.Capacity.Should().Be(4);
        result.PricePerNight.Should().Be(420);
        result.RoomSizeSquareMeters.Should().Be(58);
        result.MaximumAdults.Should().Be(3);
        result.MaximumChildren.Should().Be(1);
        result.Beds.Should().ContainSingle()
            .Which.BedType.Should().Be("King");
        result.Amenities.Should().BeEquivalentTo("Free Wi-Fi", "Air conditioning");
        roomTypeRepository.Verify(x => x.UpdateAsync(
            roomType,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task UpdateRoomTypeAsync_RejectsManagerNotAssignedToHotel()
    {
        var roomType = CreateRoomType();
        var roomTypeRepository = new Mock<IRoomTypeRepository>();
        roomTypeRepository.Setup(x => x.GetByIdWithInventoryAsync(
                roomType.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(roomType);
        var managerRepository = new Mock<IHotelManagerRepository>();
        managerRepository.Setup(x => x.IsManagerAssignedAsync(
                It.IsAny<Guid>(),
                roomType.HotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);
        var service = new RoomTypeService(
            roomTypeRepository.Object,
            new Mock<IHotelRepository>().Object,
            managerRepository.Object);

        var action = () => service.UpdateRoomTypeAsync(
            roomType.Id,
            new UpdateRoomTypeDto
            {
                Name = "Executive",
                Description = "",
                Capacity = 2,
                PricePerNight = 100
            },
            Guid.NewGuid(),
            isAdmin: false);

        await action.Should().ThrowAsync<UnauthorizedAccessException>();
        roomTypeRepository.Verify(x => x.UpdateAsync(
            It.IsAny<RoomType>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData("", 2, 100)]
    [InlineData("  ", 2, 100)]
    [InlineData("Standard", -1, 100)]
    [InlineData("Standard", 2, 0)]
    [InlineData("Standard", 2, -1)]
    public async Task CreateRoomTypeAsync_RejectsInvalidNameCapacityOrPrice(
        string name,
        int capacity,
        decimal pricePerNight)
    {
        var roomTypeRepository = new Mock<IRoomTypeRepository>();
        var hotelRepository = new Mock<IHotelRepository>();
        var service = new RoomTypeService(
            roomTypeRepository.Object,
            hotelRepository.Object,
            new Mock<IHotelManagerRepository>().Object);

        var action = () => service.CreateRoomTypeAsync(
            new CreateRoomTypeDto
            {
                HotelId = Guid.NewGuid(),
                Name = name,
                Capacity = capacity,
                PricePerNight = pricePerNight
            },
            Guid.NewGuid(),
            isAdmin: true);

        await action.Should().ThrowAsync<ArgumentException>();
        hotelRepository.Verify(x => x.GetByIdAsync(
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Never);
        roomTypeRepository.Verify(x => x.AddAsync(
            It.IsAny<RoomType>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CreateRoomTypeAsync_RejectsUnknownHotel()
    {
        var roomTypeRepository = new Mock<IRoomTypeRepository>();
        var hotelRepository = new Mock<IHotelRepository>();
        var hotelId = Guid.NewGuid();
        hotelRepository.Setup(x => x.GetByIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((Hotel?)null);
        var service = new RoomTypeService(
            roomTypeRepository.Object,
            hotelRepository.Object,
            new Mock<IHotelManagerRepository>().Object);

        var action = () => service.CreateRoomTypeAsync(
            new CreateRoomTypeDto
            {
                HotelId = hotelId,
                Name = "Standard",
                Capacity = 2,
                PricePerNight = 100
            },
            Guid.NewGuid(),
            isAdmin: true);

        await action.Should().ThrowAsync<ArgumentException>()
            .WithMessage("Hotel not found.");
        roomTypeRepository.Verify(x => x.AddAsync(
            It.IsAny<RoomType>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CreateRoomTypeAsync_RejectsManagerNotAssignedToHotel()
    {
        var roomTypeRepository = new Mock<IRoomTypeRepository>();
        var hotelRepository = new Mock<IHotelRepository>();
        var managerRepository = new Mock<IHotelManagerRepository>();
        var userId = Guid.NewGuid();
        var hotelId = Guid.NewGuid();
        managerRepository.Setup(x => x.IsManagerAssignedAsync(
                userId,
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);
        var service = new RoomTypeService(
            roomTypeRepository.Object,
            hotelRepository.Object,
            managerRepository.Object);

        var action = () => service.CreateRoomTypeAsync(
            new CreateRoomTypeDto
            {
                HotelId = hotelId,
                Name = "Standard",
                Capacity = 2,
                PricePerNight = 100
            },
            userId,
            isAdmin: false);

        await action.Should().ThrowAsync<UnauthorizedAccessException>();
        hotelRepository.Verify(x => x.GetByIdAsync(
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Never);
        roomTypeRepository.Verify(x => x.AddAsync(
            It.IsAny<RoomType>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CreateRoomTypeAsync_AllowsAssignedManagerForAssociatedHotel()
    {
        var roomTypeRepository = new Mock<IRoomTypeRepository>();
        var hotelRepository = new Mock<IHotelRepository>();
        var managerRepository = new Mock<IHotelManagerRepository>();
        var hotelId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var hotel = new Hotel
        {
            Id = hotelId,
            Name = "Hotel",
            Address = "1 Road",
            City = "City",
            Country = "Country"
        };
        hotelRepository.Setup(x => x.GetByIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);
        managerRepository.Setup(x => x.IsManagerAssignedAsync(
                userId,
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);
        var service = new RoomTypeService(
            roomTypeRepository.Object,
            hotelRepository.Object,
            managerRepository.Object);

        var result = await service.CreateRoomTypeAsync(
            new CreateRoomTypeDto
            {
                HotelId = hotelId,
                Name = "Standard",
                Capacity = 1,
                PricePerNight = 0.01m
            },
            userId,
            isAdmin: false);

        result.Capacity.Should().Be(1);
        result.PricePerNight.Should().Be(0.01m);
        managerRepository.Verify(x => x.IsManagerAssignedAsync(
            userId,
            hotelId,
            It.IsAny<CancellationToken>()), Times.Once);
        roomTypeRepository.Verify(x => x.AddAsync(
            It.Is<RoomType>(type =>
                type.HotelId == hotelId &&
                type.Capacity == 1 &&
                type.PricePerNight == 0.01m),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetRoomTypeAsync_ReturnsMappedRoomType()
    {
        var roomType = CreateRoomType();
        var roomTypeRepository = new Mock<IRoomTypeRepository>();
        roomTypeRepository.Setup(x => x.GetByIdWithInventoryAsync(
                roomType.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(roomType);
        var service = new RoomTypeService(
            roomTypeRepository.Object,
            new Mock<IHotelRepository>().Object,
            new Mock<IHotelManagerRepository>().Object);

        var result = await service.GetRoomTypeAsync(roomType.Id);

        result.Should().BeEquivalentTo(new RoomTypeDto
        {
            Id = roomType.Id,
            HotelId = roomType.HotelId,
            Name = roomType.Name,
            Description = roomType.Description,
            Capacity = roomType.Capacity,
            PricePerNight = roomType.PricePerNight
        });
    }

    [Fact]
    public async Task GetRoomTypesByHotelAsync_IncludesRoomInventoryAndPrimaryImage()
    {
        var roomType = CreateRoomType();
        roomType.Rooms =
        [
            new Room
            {
                Id = Guid.NewGuid(),
                RoomTypeId = roomType.Id,
                RoomNumber = "801",
                IsActive = true,
                PrimaryImage = new RoomImage
                {
                    Id = Guid.NewGuid(),
                    ImageUrl = "/uploads/room-801.jpg"
                }
            },
            new Room
            {
                Id = Guid.NewGuid(),
                RoomTypeId = roomType.Id,
                RoomNumber = "802",
                IsActive = false
            }
        ];
        var roomTypeRepository = new Mock<IRoomTypeRepository>();
        roomTypeRepository.Setup(x => x.GetByHotelIdWithInventoryAsync(
                roomType.HotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync([roomType]);
        var service = new RoomTypeService(
            roomTypeRepository.Object,
            new Mock<IHotelRepository>().Object,
            new Mock<IHotelManagerRepository>().Object);

        var result = await service.GetRoomTypesByHotelAsync(roomType.HotelId);

        result.Should().ContainSingle();
        result[0].PhysicalRoomCount.Should().Be(2);
        result[0].ActiveRoomCount.Should().Be(1);
        result[0].ImageUrl.Should().Be("/uploads/room-801.jpg");
    }

    [Fact]
    public async Task GetRoomTypeAsync_ReturnsNullWhenRoomTypeDoesNotExist()
    {
        var roomTypeRepository = new Mock<IRoomTypeRepository>();
        var id = Guid.NewGuid();
        roomTypeRepository.Setup(x => x.GetByIdAsync(
                id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((RoomType?)null);
        var service = new RoomTypeService(
            roomTypeRepository.Object,
            new Mock<IHotelRepository>().Object,
            new Mock<IHotelManagerRepository>().Object);

        var result = await service.GetRoomTypeAsync(id);

        result.Should().BeNull();
    }

    [Fact]
    public async Task GetRoomTypesByHotelAsync_ReturnsTypesForRequestedHotel()
    {
        var hotelId = Guid.NewGuid();
        var expectedRoomTypes = new List<RoomType>
        {
            CreateRoomType(hotelId, "Standard"),
            CreateRoomType(hotelId, "Family")
        };
        var roomTypeRepository = new Mock<IRoomTypeRepository>();
        roomTypeRepository.Setup(x => x.GetByHotelIdWithInventoryAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(expectedRoomTypes);
        var service = new RoomTypeService(
            roomTypeRepository.Object,
            new Mock<IHotelRepository>().Object,
            new Mock<IHotelManagerRepository>().Object);

        var result = await service.GetRoomTypesByHotelAsync(hotelId);

        result.Should().HaveCount(2);
        result.Select(type => type.Name).Should().Equal("Standard", "Family");
        result.Should().OnlyContain(type => type.HotelId == hotelId);
    }

    [Fact]
    public async Task GetRoomTypesByHotelAsync_ReturnsEmptyListWhenHotelHasNoTypes()
    {
        var roomTypeRepository = new Mock<IRoomTypeRepository>();
        var hotelId = Guid.NewGuid();
        roomTypeRepository.Setup(x => x.GetByHotelIdWithInventoryAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<RoomType>());
        var service = new RoomTypeService(
            roomTypeRepository.Object,
            new Mock<IHotelRepository>().Object,
            new Mock<IHotelManagerRepository>().Object);

        var result = await service.GetRoomTypesByHotelAsync(hotelId);

        result.Should().BeEmpty();
    }

    [Fact]
    public async Task CreateRoomTypeAsync_AdminDoesNotNeedManagerAssignment()
    {
        var hotelId = Guid.NewGuid();
        var hotelRepository = new Mock<IHotelRepository>();
        hotelRepository.Setup(x => x.GetByIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Hotel
            {
                Id = hotelId,
                Name = "Hotel",
                Address = "1 Road",
                City = "City",
                Country = "Country"
            });
        var managerRepository = new Mock<IHotelManagerRepository>();
        var service = new RoomTypeService(
            new Mock<IRoomTypeRepository>().Object,
            hotelRepository.Object,
            managerRepository.Object);

        await service.CreateRoomTypeAsync(
            new CreateRoomTypeDto
            {
                HotelId = hotelId,
                Name = "Standard",
                Capacity = 2,
                PricePerNight = 100
            },
            Guid.NewGuid(),
            isAdmin: true);

        managerRepository.Verify(x => x.IsManagerAssignedAsync(
            It.IsAny<Guid>(),
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CreateRoomAsync_RejectsUnknownRoomType()
    {
        var roomRepository = new Mock<IRoomManagementRepository>();
        var roomTypeRepository = new Mock<IRoomTypeRepository>();
        var roomTypeId = Guid.NewGuid();
        roomTypeRepository.Setup(x => x.GetByIdAsync(
                roomTypeId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((RoomType?)null);
        var service = new RoomManagementService(
            roomRepository.Object,
            roomTypeRepository.Object,
            new Mock<IHotelManagerRepository>().Object);

        var action = () => service.CreateRoomAsync(
            new CreateRoomDto
            {
                RoomTypeId = roomTypeId,
                RoomNumber = "101",
                Floor = 1
            },
            Guid.NewGuid(),
            isAdmin: true);

        await action.Should().ThrowAsync<ArgumentException>()
            .WithMessage("Room type not found.");
        roomRepository.Verify(x => x.AddAsync(
            It.IsAny<Room>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task GetRoomAsync_ReturnsMappedRoom()
    {
        var room = new Room
        {
            Id = Guid.NewGuid(),
            RoomTypeId = Guid.NewGuid(),
            RoomNumber = "101",
            Floor = 0,
            IsActive = false
        };
        var roomRepository = new Mock<IRoomManagementRepository>();
        roomRepository.Setup(x => x.GetByIdAsync(
                room.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(room);
        var service = new RoomManagementService(
            roomRepository.Object,
            new Mock<IRoomTypeRepository>().Object,
            new Mock<IHotelManagerRepository>().Object);

        var result = await service.GetRoomAsync(room.Id);

        result.Should().BeEquivalentTo(new RoomDto
        {
            Id = room.Id,
            RoomTypeId = room.RoomTypeId,
            RoomNumber = room.RoomNumber,
            Floor = room.Floor,
            IsActive = false
        });
    }

    [Fact]
    public async Task GetRoomAsync_ReturnsNullWhenRoomDoesNotExist()
    {
        var roomRepository = new Mock<IRoomManagementRepository>();
        var id = Guid.NewGuid();
        roomRepository.Setup(x => x.GetByIdAsync(
                id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((Room?)null);
        var service = new RoomManagementService(
            roomRepository.Object,
            new Mock<IRoomTypeRepository>().Object,
            new Mock<IHotelManagerRepository>().Object);

        var result = await service.GetRoomAsync(id);

        result.Should().BeNull();
    }

    [Fact]
    public async Task GetRoomsByRoomTypeAsync_ReturnsRoomsOfRequestedType()
    {
        var roomTypeId = Guid.NewGuid();
        var rooms = new List<Room>
        {
            new()
            {
                Id = Guid.NewGuid(),
                RoomTypeId = roomTypeId,
                RoomNumber = "101",
                Floor = 1
            },
            new()
            {
                Id = Guid.NewGuid(),
                RoomTypeId = roomTypeId,
                RoomNumber = "102",
                Floor = 1,
                IsActive = false
            }
        };
        var roomRepository = new Mock<IRoomManagementRepository>();
        roomRepository.Setup(x => x.GetByRoomTypeIdAsync(
                roomTypeId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(rooms);
        var service = new RoomManagementService(
            roomRepository.Object,
            new Mock<IRoomTypeRepository>().Object,
            new Mock<IHotelManagerRepository>().Object);

        var result = await service.GetRoomsByRoomTypeAsync(roomTypeId);

        result.Should().HaveCount(2);
        result.Select(room => room.RoomNumber).Should().Equal("101", "102");
        result.Should().OnlyContain(room => room.RoomTypeId == roomTypeId);
        result[1].IsActive.Should().BeFalse();
    }

    [Fact]
    public async Task CreateRoomAsync_AllowsGroundFloorAndPersistsRoomTypeAssociation()
    {
        var roomType = CreateRoomType();
        var roomTypeRepository = new Mock<IRoomTypeRepository>();
        roomTypeRepository.Setup(x => x.GetByIdAsync(
                roomType.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(roomType);
        var managerRepository = new Mock<IHotelManagerRepository>();
        managerRepository.Setup(x => x.IsManagerAssignedAsync(
                It.IsAny<Guid>(),
                roomType.HotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);
        var roomRepository = new Mock<IRoomManagementRepository>();
        var service = new RoomManagementService(
            roomRepository.Object,
            roomTypeRepository.Object,
            managerRepository.Object);

        var result = await service.CreateRoomAsync(
            new CreateRoomDto
            {
                RoomTypeId = roomType.Id,
                RoomNumber = "G01",
                Floor = 0
            },
            Guid.NewGuid(),
            isAdmin: false);

        result.Floor.Should().Be(0);
        result.RoomTypeId.Should().Be(roomType.Id);
        managerRepository.Verify(x => x.IsManagerAssignedAsync(
            It.IsAny<Guid>(),
            roomType.HotelId,
            It.IsAny<CancellationToken>()), Times.Once);
        roomRepository.Verify(x => x.AddAsync(
            It.Is<Room>(createdRoom =>
                createdRoom.RoomTypeId == roomType.Id &&
                createdRoom.Floor == 0),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task UpdateRoomAsync_RejectsNonexistentRoom()
    {
        var roomRepository = new Mock<IRoomManagementRepository>();
        var id = Guid.NewGuid();
        roomRepository.Setup(x => x.GetByIdAsync(
                id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((Room?)null);
        var service = new RoomManagementService(
            roomRepository.Object,
            new Mock<IRoomTypeRepository>().Object,
            new Mock<IHotelManagerRepository>().Object);

        var action = () => service.UpdateRoomAsync(
            id,
            new UpdateRoomDto { RoomNumber = "102", Floor = 2 },
            Guid.NewGuid(),
            isAdmin: true);

        await action.Should().ThrowAsync<ArgumentException>()
            .WithMessage("Room not found.");
        roomRepository.Verify(x => x.UpdateAsync(
            It.IsAny<Room>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData(" ", 1)]
    [InlineData("102", -1)]
    public async Task UpdateRoomAsync_RejectsInvalidRoomNumberOrFloor(
        string roomNumber,
        int floor)
    {
        var room = new Room
        {
            Id = Guid.NewGuid(),
            RoomNumber = "101",
            Floor = 1,
            RoomType = CreateRoomType()
        };
        var roomRepository = new Mock<IRoomManagementRepository>();
        roomRepository.Setup(x => x.GetByIdAsync(
                room.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(room);
        var managerRepository = new Mock<IHotelManagerRepository>();
        var service = new RoomManagementService(
            roomRepository.Object,
            new Mock<IRoomTypeRepository>().Object,
            managerRepository.Object);

        var action = () => service.UpdateRoomAsync(
            room.Id,
            new UpdateRoomDto { RoomNumber = roomNumber, Floor = floor },
            Guid.NewGuid(),
            isAdmin: true);

        await action.Should().ThrowAsync<ArgumentException>();
        roomRepository.Verify(x => x.UpdateAsync(
            It.IsAny<Room>(),
            It.IsAny<CancellationToken>()), Times.Never);
        managerRepository.Verify(x => x.IsManagerAssignedAsync(
            It.IsAny<Guid>(),
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task UpdateRoomAsync_RejectsManagerNotAssignedToRoomHotel()
    {
        var roomType = CreateRoomType();
        var room = new Room
        {
            Id = Guid.NewGuid(),
            RoomType = roomType,
            RoomNumber = "101",
            Floor = 1
        };
        var roomRepository = new Mock<IRoomManagementRepository>();
        roomRepository.Setup(x => x.GetByIdAsync(
                room.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(room);
        var managerRepository = new Mock<IHotelManagerRepository>();
        managerRepository.Setup(x => x.IsManagerAssignedAsync(
                It.IsAny<Guid>(),
                roomType.HotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);
        var service = new RoomManagementService(
            roomRepository.Object,
            new Mock<IRoomTypeRepository>().Object,
            managerRepository.Object);

        var action = () => service.UpdateRoomAsync(
            room.Id,
            new UpdateRoomDto { RoomNumber = "102", Floor = 2 },
            Guid.NewGuid(),
            isAdmin: false);

        await action.Should().ThrowAsync<UnauthorizedAccessException>();
        roomRepository.Verify(x => x.UpdateAsync(
            It.IsAny<Room>(),
            It.IsAny<CancellationToken>()), Times.Never);
        managerRepository.Verify(x => x.IsManagerAssignedAsync(
            It.IsAny<Guid>(),
            roomType.HotelId,
            It.IsAny<CancellationToken>()), Times.Once);
        room.RoomNumber.Should().Be("101");
        room.Floor.Should().Be(1);
    }

    [Fact]
    public async Task ToggleRoomStatusAsync_RejectsNonexistentRoom()
    {
        var roomRepository = new Mock<IRoomManagementRepository>();
        var id = Guid.NewGuid();
        roomRepository.Setup(x => x.GetByIdAsync(
                id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((Room?)null);
        var service = new RoomManagementService(
            roomRepository.Object,
            new Mock<IRoomTypeRepository>().Object,
            new Mock<IHotelManagerRepository>().Object);

        var action = () => service.ToggleRoomStatusAsync(
            id,
            Guid.NewGuid(),
            isAdmin: true);

        await action.Should().ThrowAsync<ArgumentException>()
            .WithMessage("Room not found.");
        roomRepository.Verify(x => x.UpdateAsync(
            It.IsAny<Room>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task ToggleRoomStatusAsync_RejectsManagerNotAssignedToRoomHotel()
    {
        var roomType = CreateRoomType();
        var room = new Room
        {
            Id = Guid.NewGuid(),
            RoomType = roomType,
            RoomNumber = "101",
            Floor = 1,
            IsActive = true
        };
        var roomRepository = new Mock<IRoomManagementRepository>();
        roomRepository.Setup(x => x.GetByIdAsync(
                room.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(room);
        var managerRepository = new Mock<IHotelManagerRepository>();
        managerRepository.Setup(x => x.IsManagerAssignedAsync(
                It.IsAny<Guid>(),
                roomType.HotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);
        var service = new RoomManagementService(
            roomRepository.Object,
            new Mock<IRoomTypeRepository>().Object,
            managerRepository.Object);

        var action = () => service.ToggleRoomStatusAsync(
            room.Id,
            Guid.NewGuid(),
            isAdmin: false);

        await action.Should().ThrowAsync<UnauthorizedAccessException>();
        room.IsActive.Should().BeTrue();
        roomRepository.Verify(x => x.UpdateAsync(
            It.IsAny<Room>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task ToggleRoomStatusAsync_ReactivatesInactiveRoom()
    {
        var room = new Room
        {
            Id = Guid.NewGuid(),
            RoomNumber = "101",
            RoomType = CreateRoomType(),
            IsActive = false
        };
        var roomRepository = new Mock<IRoomManagementRepository>();
        roomRepository.Setup(x => x.GetByIdAsync(
                room.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(room);
        var service = new RoomManagementService(
            roomRepository.Object,
            new Mock<IRoomTypeRepository>().Object,
            new Mock<IHotelManagerRepository>().Object);

        var result = await service.ToggleRoomStatusAsync(
            room.Id,
            Guid.NewGuid(),
            isAdmin: true);

        result.IsActive.Should().BeTrue();
        roomRepository.Verify(x => x.UpdateAsync(
            room,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    private static RoomType CreateRoomType(
        Guid? hotelId = null,
        string name = "Standard") => new()
    {
        Id = Guid.NewGuid(),
        HotelId = hotelId ?? Guid.NewGuid(),
        Name = name,
        Capacity = 2,
        PricePerNight = 100
    };
}
