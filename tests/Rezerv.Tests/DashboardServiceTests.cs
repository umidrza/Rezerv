using FluentAssertions;
using Microsoft.Extensions.Caching.Memory;
using Moq;
using Rezerv.Application.DTOs.Dashboard;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Services;

namespace Rezerv.Tests;

public sealed class DashboardServiceTests
{
    [Fact]
    public async Task GetAdminDashboardAsync_CombinesGlobalStatisticsAndCachesResult()
    {
        var bookings = new Mock<IBookingRepository>();
        var hotels = new Mock<IHotelRepository>();
        var users = new Mock<IUserRepository>();
        bookings.Setup(x => x.GetDashboardCountsAsync(
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new BookingDashboardCounts(14, 3, 8));
        hotels.Setup(x => x.GetDashboardCountsAsync(
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new HotelDashboardCounts(6, 5));
        users.Setup(x => x.CountAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(25);
        var service = CreateService(bookings, hotels, users);

        var first = await service.GetAdminDashboardAsync();
        var second = await service.GetAdminDashboardAsync();

        first.TotalBookings.Should().Be(14);
        first.PendingBookings.Should().Be(3);
        first.ApprovedBookings.Should().Be(8);
        first.TotalHotels.Should().Be(6);
        first.ActiveHotels.Should().Be(5);
        first.TotalUsers.Should().Be(25);
        second.Should().BeSameAs(first);
        bookings.Verify(x => x.GetDashboardCountsAsync(
            It.IsAny<CancellationToken>()), Times.Once);
        users.Verify(x => x.CountAsync(
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetManagerDashboardAsync_UsesManagerScopedRepositories()
    {
        var managerId = Guid.NewGuid();
        var bookings = new Mock<IBookingRepository>();
        var hotels = new Mock<IHotelRepository>();
        var managerDashboard = new Mock<IManagerDashboardRepository>();
        bookings.Setup(x => x.GetDashboardCountsByManagerIdAsync(
                managerId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new BookingDashboardCounts(4, 1, 2));
        hotels.Setup(x => x.GetDashboardCountsByManagerIdAsync(
                managerId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new HotelDashboardCounts(2, 1));
        managerDashboard.Setup(x => x.GetAnalyticsAsync(
                managerId,
                It.IsAny<DateTimeOffset>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(EmptyManagerAnalytics());
        var service = CreateService(
            bookings,
            hotels,
            new Mock<IUserRepository>(),
            managerDashboard);

        var result = await service.GetManagerDashboardAsync(managerId);

        result.TotalBookings.Should().Be(4);
        result.TotalHotels.Should().Be(2);
        result.TotalUsers.Should().Be(0);
        result.ManagerAnalytics.Should().NotBeNull();
        managerDashboard.Verify(x => x.GetAnalyticsAsync(
            managerId,
            It.IsAny<DateTimeOffset>(),
            It.IsAny<CancellationToken>()), Times.Once);
        bookings.Verify(x => x.GetDashboardCountsByManagerIdAsync(
            managerId,
            It.IsAny<CancellationToken>()), Times.Once);
        hotels.Verify(x => x.GetDashboardCountsByManagerIdAsync(
            managerId,
            It.IsAny<CancellationToken>()), Times.Once);
        bookings.Verify(x => x.GetDashboardCountsAsync(
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task GetCustomerDashboardAsync_KeepsCacheEntriesPerCustomer()
    {
        var bookings = new Mock<IBookingRepository>();
        bookings.Setup(x => x.GetDashboardCountsByUserIdAsync(
                It.IsAny<Guid>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((Guid _, CancellationToken _) =>
                new BookingDashboardCounts(1, 0, 1));
        var service = CreateService(
            bookings,
            new Mock<IHotelRepository>(),
            new Mock<IUserRepository>());
        var firstCustomer = Guid.NewGuid();
        var secondCustomer = Guid.NewGuid();

        var first = await service.GetCustomerDashboardAsync(firstCustomer);
        var second = await service.GetCustomerDashboardAsync(secondCustomer);

        first.Should().NotBeSameAs(second);
        bookings.Verify(x => x.GetDashboardCountsByUserIdAsync(
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Exactly(2));
        bookings.Verify(x => x.GetDashboardCountsByUserIdAsync(
            firstCustomer,
            It.IsAny<CancellationToken>()), Times.Once);
        bookings.Verify(x => x.GetDashboardCountsByUserIdAsync(
            secondCustomer,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    private static DashboardService CreateService(
        Mock<IBookingRepository> bookings,
        Mock<IHotelRepository> hotels,
        Mock<IUserRepository> users,
        Mock<IManagerDashboardRepository>? managerDashboard = null)
    {
        bookings.Setup(x => x.GetRecentAsync(
                It.IsAny<int>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        bookings.Setup(x => x.GetRecentByManagerIdAsync(
                It.IsAny<Guid>(),
                It.IsAny<int>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        bookings.Setup(x => x.GetRecentByUserIdAsync(
                It.IsAny<Guid>(),
                It.IsAny<int>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        managerDashboard ??= new Mock<IManagerDashboardRepository>();
        managerDashboard.Setup(x => x.GetAnalyticsAsync(
                It.IsAny<Guid>(),
                It.IsAny<DateTimeOffset>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(EmptyManagerAnalytics());

        return new DashboardService(
            bookings.Object,
            hotels.Object,
            users.Object,
            managerDashboard.Object,
            new MemoryCache(new MemoryCacheOptions()));
    }

    private static ManagerDashboardAnalyticsDto EmptyManagerAnalytics() =>
        new(0, 0, 0, 0, 0, 0, 0, 0, 0, [], [], [], [], [], []);
}
