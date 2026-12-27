using FluentAssertions;
using Moq;
using Rezerv.Application.DTOs.Notifications;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Services;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;

namespace Rezerv.Tests;

public sealed class InAppNotificationServiceTests
{
    [Fact]
    public async Task GetNotificationsAsync_MapsItemsAndCategoryCounts()
    {
        var userId = Guid.NewGuid();
        var notification = CreateNotification(userId, NotificationCategory.Bookings);
        var repository = new Mock<INotificationRepository>();
        repository.Setup(x => x.GetLatestByUserIdAsync(
                userId,
                100,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync([notification]);
        repository.Setup(x => x.GetCountsByUserIdAsync(
                userId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new NotificationCounts(3, 2, 1, 1, 1));
        var service = new InAppNotificationService(repository.Object);

        var result = await service.GetNotificationsAsync(userId);

        result.Items.Should().ContainSingle()
            .Which.Category.Should().Be(nameof(NotificationCategory.Bookings));
        result.TotalCount.Should().Be(3);
        result.UnreadCount.Should().Be(2);
        result.BookingCount.Should().Be(1);
        result.PriceAlertCount.Should().Be(1);
        result.SecurityCount.Should().Be(1);
    }

    [Fact]
    public async Task NotifyBookingSubmittedAsync_DoesNotCreateWhenBookingNotificationsAreDisabled()
    {
        var userId = Guid.NewGuid();
        var repository = new Mock<INotificationRepository>();
        repository.Setup(x => x.GetPreferencesAsync(
                userId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new UserNotificationPreferences
            {
                UserId = userId,
                BookingNotificationsEnabled = false
            });
        var service = new InAppNotificationService(repository.Object);

        await service.NotifyBookingSubmittedAsync(
            userId,
            Guid.NewGuid(),
            "City Hotel",
            new DateTime(2027, 1, 14, 0, 0, 0, DateTimeKind.Utc));

        repository.Verify(x => x.AddIfNotExistsAsync(
            It.IsAny<UserNotification>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task NotifyLowerHotelRateAsync_NotifiesUsersWhoSavedTheHotel()
    {
        var hotelId = Guid.NewGuid();
        var roomTypeId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var repository = new Mock<INotificationRepository>();
        repository.Setup(x => x.GetFavoriteUserIdsByHotelIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync([userId]);
        repository.Setup(x => x.GetPreferencesAsync(
                userId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((UserNotificationPreferences?)null);
        var service = new InAppNotificationService(repository.Object);

        await service.NotifyLowerHotelRateAsync(
            hotelId,
            "Caspi Hotel",
            roomTypeId,
            198);

        repository.Verify(x => x.AddIfNotExistsAsync(
            It.Is<UserNotification>(notification =>
                notification.UserId == userId &&
                notification.Category == NotificationCategory.PriceAlerts &&
                notification.PricePerNight == 198 &&
                notification.DeduplicationKey == $"price-drop:{hotelId}:{roomTypeId}"),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task ProcessScheduledNotificationsAsync_CreatesReminderAndReviewPrompt()
    {
        var now = new DateTimeOffset(2027, 1, 12, 0, 0, 0, TimeSpan.Zero);
        var userId = Guid.NewGuid();
        var hotelId = Guid.NewGuid();
        var upcoming = new Booking
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            HotelId = hotelId,
            Hotel = CreateHotel(hotelId, "Upcoming Hotel"),
            CheckIn = now.AddDays(1).UtcDateTime,
            CheckOut = now.AddDays(3).UtcDateTime,
            Status = BookingStatus.Approved
        };
        var completed = new Booking
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            HotelId = hotelId,
            Hotel = CreateHotel(hotelId, "Completed Hotel"),
            CheckIn = now.AddDays(-3).UtcDateTime,
            CheckOut = now.AddDays(-1).UtcDateTime,
            Status = BookingStatus.Completed
        };
        var repository = new Mock<INotificationRepository>();
        repository.Setup(x => x.GetUpcomingCheckInBookingsAsync(
                now.UtcDateTime,
                now.AddHours(48).UtcDateTime,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync([upcoming]);
        repository.Setup(x => x.GetReviewPromptBookingsAsync(
                now.AddDays(-7).UtcDateTime,
                now.UtcDateTime,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync([completed]);
        repository.Setup(x => x.GetPreferencesAsync(
                userId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((UserNotificationPreferences?)null);
        var service = new InAppNotificationService(repository.Object);

        await service.ProcessScheduledNotificationsAsync(now);

        repository.Verify(x => x.AddIfNotExistsAsync(
            It.Is<UserNotification>(notification =>
                notification.Title == "Check-in is within 48 hours" &&
                notification.DeduplicationKey == $"check-in-reminder:{upcoming.Id}"),
            It.IsAny<CancellationToken>()), Times.Once);
        repository.Verify(x => x.AddIfNotExistsAsync(
            It.Is<UserNotification>(notification =>
                notification.Title == "How was your stay at Completed Hotel?" &&
                notification.DeduplicationKey == $"review-prompt:{completed.Id}"),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    private static UserNotification CreateNotification(
        Guid userId,
        NotificationCategory category) =>
        new()
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            Category = category,
            Title = "Test notification",
            Message = "Test message",
            CreatedAt = DateTimeOffset.UtcNow
        };

    private static Hotel CreateHotel(Guid hotelId, string name) => new()
    {
        Id = hotelId,
        Name = name,
        Address = "1 Test Road",
        City = "Test City",
        Country = "Test Country"
    };
}
