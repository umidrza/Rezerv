using FluentAssertions;
using Moq;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Services;
using Rezerv.Domain.Entities;

namespace Rezerv.Tests;

public sealed class HotelFavoriteServiceTests
{
    [Fact]
    public async Task AddFavoriteAsync_AddsActiveHotelOnce()
    {
        var userId = Guid.NewGuid();
        var hotel = CreateHotel(isActive: true);
        var hotels = new Mock<IHotelRepository>();
        var favorites = new Mock<IHotelFavoriteRepository>();
        hotels.Setup(x => x.GetByIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);
        favorites.Setup(x => x.GetAsync(
                userId,
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((HotelFavorite?)null);
        var service = new HotelFavoriteService(
            favorites.Object,
            hotels.Object);

        await service.AddFavoriteAsync(userId, hotel.Id);

        favorites.Verify(x => x.AddAsync(
            It.Is<HotelFavorite>(favorite =>
                favorite.UserId == userId &&
                favorite.HotelId == hotel.Id),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task AddFavoriteAsync_RejectsInactiveHotel()
    {
        var hotel = CreateHotel(isActive: false);
        var hotels = new Mock<IHotelRepository>();
        var favorites = new Mock<IHotelFavoriteRepository>();
        hotels.Setup(x => x.GetByIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);
        var service = new HotelFavoriteService(
            favorites.Object,
            hotels.Object);

        var action = () => service.AddFavoriteAsync(Guid.NewGuid(), hotel.Id);

        await action.Should().ThrowAsync<ArgumentException>();
        favorites.Verify(x => x.AddAsync(
            It.IsAny<HotelFavorite>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task AddFavoriteAsync_RejectsDuplicateFavorite()
    {
        var userId = Guid.NewGuid();
        var hotel = CreateHotel(isActive: true);
        var hotels = new Mock<IHotelRepository>();
        var favorites = new Mock<IHotelFavoriteRepository>();
        hotels.Setup(x => x.GetByIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);
        favorites.Setup(x => x.GetAsync(
                userId,
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new HotelFavorite
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                HotelId = hotel.Id,
                Hotel = hotel
            });
        var service = new HotelFavoriteService(
            favorites.Object,
            hotels.Object);

        var action = () => service.AddFavoriteAsync(userId, hotel.Id);

        await action.Should().ThrowAsync<InvalidOperationException>();
        favorites.Verify(x => x.AddAsync(
            It.IsAny<HotelFavorite>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    private static Hotel CreateHotel(bool isActive) => new()
    {
        Id = Guid.NewGuid(),
        Name = "Favorite Hotel",
        Address = "1 Road",
        City = "City",
        Country = "Country",
        IsActive = isActive
    };
}
