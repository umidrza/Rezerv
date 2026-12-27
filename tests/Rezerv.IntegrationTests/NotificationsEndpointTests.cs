using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using Rezerv.Application.DTOs.Notifications;
using Rezerv.IntegrationTests.Infrastructure;

namespace Rezerv.IntegrationTests;

[Collection(PostgreSqlCollection.Name)]
public sealed class NotificationsEndpointTests(PostgreSqlFixture postgres)
    : ApiIntegrationTestBase(postgres)
{
    [Fact]
    public async Task CustomerCanReadAndManageOnlyTheirOwnNotifications()
    {
        var customer = await RegisterCustomerAsync();

        var response = await customer.Client.GetAsync("/api/notifications");
        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var center = await ReadJsonAsync<NotificationCenterResponse>(response);
        center.Items.Should().ContainSingle(notification =>
            notification.Category == "Security" &&
            notification.Title == "New sign-in detected");
        center.UnreadCount.Should().Be(1);

        var notificationId = center.Items.Single().Id;
        var markReadResponse = await customer.Client.PatchAsync(
            $"/api/notifications/{notificationId}/read",
            content: null);
        markReadResponse.StatusCode.Should().Be(HttpStatusCode.NoContent);

        var unreadResponse = await customer.Client.GetAsync(
            "/api/notifications/unread-count");
        unreadResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        var unreadCount = await ReadJsonAsync<UnreadCountResponse>(unreadResponse);
        unreadCount.UnreadCount.Should().Be(0);

        var otherCustomer = await RegisterCustomerAsync();
        var unauthorizedMarkResponse = await otherCustomer.Client.PatchAsync(
            $"/api/notifications/{notificationId}/read",
            content: null);
        unauthorizedMarkResponse.StatusCode.Should().Be(HttpStatusCode.NotFound);

        var markAllResponse = await customer.Client.PostAsync(
            "/api/notifications/read-all",
            content: null);
        markAllResponse.StatusCode.Should().Be(HttpStatusCode.NoContent);
    }

    [Fact]
    public async Task PreferencesPersistAndDisableBookingNotifications()
    {
        var customer = await RegisterCustomerAsync();
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client);
        var roomType = await CreateRoomTypeAsync(admin.Client, hotel.Id);
        var room = await CreateRoomAsync(admin.Client, roomType.Id);
        await CreateBookingAsync(customer.Client, hotel.Id, room.Id);

        var initialCenterResponse = await customer.Client.GetAsync("/api/notifications");
        var initialCenter = await ReadJsonAsync<NotificationCenterResponse>(
            initialCenterResponse);
        initialCenter.BookingCount.Should().Be(1);

        var updateResponse = await customer.Client.PutAsJsonAsync(
            "/api/notifications/preferences",
            new UpdateNotificationPreferencesRequest
            {
                BookingNotificationsEnabled = false,
                PriceAlertsEnabled = true,
                SecurityNotificationsEnabled = true
            });
        updateResponse.StatusCode.Should().Be(HttpStatusCode.OK);

        var nextCheckIn = DateTime.UtcNow.Date.AddDays(30);
        await CreateBookingAsync(
            customer.Client,
            hotel.Id,
            room.Id,
            nextCheckIn,
            nextCheckIn.AddDays(2));

        var centerResponse = await customer.Client.GetAsync("/api/notifications");
        var center = await ReadJsonAsync<NotificationCenterResponse>(centerResponse);
        center.BookingCount.Should().Be(1);
        center.Items.Should().Contain(notification =>
            notification.Category == "Security");

        var preferencesResponse = await customer.Client.GetAsync(
            "/api/notifications/preferences");
        var preferences = await ReadJsonAsync<NotificationPreferencesResponse>(
            preferencesResponse);
        preferences.BookingNotificationsEnabled.Should().BeFalse();
        preferences.PriceAlertsEnabled.Should().BeTrue();
    }

    [Fact]
    public async Task AddingANewLowestRateForAFavoriteHotelCreatesAPriceAlert()
    {
        var customer = await RegisterCustomerAsync();
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client);
        await CreateRoomTypeAsync(admin.Client, hotel.Id);

        var favoriteResponse = await customer.Client.PostAsync(
            $"/api/favorites/{hotel.Id}",
            content: null);
        favoriteResponse.StatusCode.Should().Be(HttpStatusCode.NoContent);

        var lowerRateResponse = await admin.Client.PostAsJsonAsync(
            "/api/roomtypes",
            new
            {
                HotelId = hotel.Id,
                Name = "Lower Rate Room",
                Description = "New room offer.",
                Capacity = 2,
                PricePerNight = 90m
            });
        lowerRateResponse.StatusCode.Should().Be(HttpStatusCode.OK);

        var centerResponse = await customer.Client.GetAsync("/api/notifications");
        var center = await ReadJsonAsync<NotificationCenterResponse>(centerResponse);
        center.PriceAlertCount.Should().Be(1);
        center.Items.Should().Contain(notification =>
            notification.Category == "PriceAlerts" &&
            notification.PricePerNight == 90m &&
            notification.TargetUrl == $"/hotels/{hotel.Id}");
    }

    private sealed record UnreadCountResponse(int UnreadCount);
}
