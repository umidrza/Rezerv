using FluentAssertions;
using Moq;
using Rezerv.Application.DTOs.HotelManager;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Services;
using Rezerv.Domain.Entities;

namespace Rezerv.Tests;

public sealed class HotelManagerServiceTests
{
    [Fact]
    public async Task AssignManagerAsync_AddsAssignmentAndManagerRole()
    {
        var hotelId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var hotel = new Hotel
        {
            Id = hotelId,
            Name = "Managed Hotel",
            Address = "1 Road",
            City = "City",
            Country = "Country"
        };
        var hotels = new Mock<IHotelRepository>();
        var assignments = new Mock<IHotelManagerRepository>();
        var roles = new Mock<IUserRoleService>();
        hotels.Setup(x => x.GetByIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);
        assignments.Setup(x => x.IsManagerAssignedAsync(
                userId,
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);
        var service = new HotelManagerService(
            assignments.Object,
            hotels.Object,
            roles.Object);

        await service.AssignManagerAsync(new AssignHotelManagerDto
        {
            HotelId = hotelId,
            UserId = userId
        });

        assignments.Verify(x => x.AddAsync(
            It.Is<HotelManager>(manager =>
                manager.UserId == userId &&
                manager.HotelId == hotelId),
            It.IsAny<CancellationToken>()), Times.Once);
        roles.Verify(x => x.AssignRoleAsync(
            userId,
            "HotelManager",
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task AssignManagerAsync_RejectsAlreadyAssignedManager()
    {
        var hotelId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var hotels = new Mock<IHotelRepository>();
        hotels.Setup(x => x.GetByIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Hotel
            {
                Id = hotelId,
                Name = "Managed Hotel",
                Address = "1 Road",
                City = "City",
                Country = "Country"
            });
        var assignments = new Mock<IHotelManagerRepository>();
        assignments.Setup(x => x.IsManagerAssignedAsync(
                userId,
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);
        var roles = new Mock<IUserRoleService>();
        var service = new HotelManagerService(
            assignments.Object,
            hotels.Object,
            roles.Object);

        var action = () => service.AssignManagerAsync(new AssignHotelManagerDto
        {
            HotelId = hotelId,
            UserId = userId
        });

        await action.Should().ThrowAsync<ArgumentException>()
            .WithMessage("*already assigned*");
        assignments.Verify(x => x.AddAsync(
            It.IsAny<HotelManager>(),
            It.IsAny<CancellationToken>()), Times.Never);
        roles.Verify(x => x.AssignRoleAsync(
            It.IsAny<Guid>(),
            It.IsAny<string>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }
}
