using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using Rezerv.Application.DTOs.HotelReview;
using Rezerv.Domain.Enums;
using Rezerv.IntegrationTests.Infrastructure;

namespace Rezerv.IntegrationTests;

[Collection(PostgreSqlCollection.Name)]
public sealed class HotelReviewEndpointTests : ApiIntegrationTestBase
{
    public HotelReviewEndpointTests(PostgreSqlFixture postgres)
        : base(postgres)
    {
    }

    [Fact]
    public async Task Customer_CreatesAndRetrievesReviewAfterCompletedStay()
    {
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client);
        var roomType = await CreateRoomTypeAsync(admin.Client, hotel.Id);
        var room = await CreateRoomAsync(admin.Client, roomType.Id);
        var customer = await RegisterCustomerAsync();
        await SeedCompletedApprovedBookingAsync(
            customer.User.Id,
            hotel.Id,
            room.Id);

        var eligibleResponse = await customer.Client.GetAsync(
            $"/api/hotels/{hotel.Id}/reviews/eligibility");
        eligibleResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        (await ReadJsonAsync<bool>(eligibleResponse)).Should().BeTrue();

        var reviewResponse = await customer.Client.PostAsJsonAsync(
            $"/api/hotels/{hotel.Id}/reviews",
            new CreateHotelReviewDto
            {
                Rating = 5,
                Comment = "  Excellent stay.  "
            });
        reviewResponse.StatusCode.Should().Be(HttpStatusCode.Created);
        var review = await ReadJsonAsync<HotelReviewDto>(reviewResponse);
        review.HotelId.Should().Be(hotel.Id);
        review.UserId.Should().Be(customer.User.Id);
        review.Rating.Should().Be(5);
        review.Comment.Should().Be("Excellent stay.");

        var reviewsResponse = await Client.GetAsync(
            $"/api/hotels/{hotel.Id}/reviews");
        reviewsResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        (await ReadJsonAsync<List<HotelReviewDto>>(reviewsResponse))
            .Should().ContainSingle()
            .Which.Id.Should().Be(review.Id);

        var duplicateResponse = await customer.Client.PostAsJsonAsync(
            $"/api/hotels/{hotel.Id}/reviews",
            new CreateHotelReviewDto
            {
                Rating = 4,
                Comment = "A second review."
            });
        duplicateResponse.StatusCode.Should().Be(HttpStatusCode.Conflict);

        var noLongerEligibleResponse = await customer.Client.GetAsync(
            $"/api/hotels/{hotel.Id}/reviews/eligibility");
        (await ReadJsonAsync<bool>(noLongerEligibleResponse)).Should().BeFalse();

        var adminReviewResponse = await admin.Client.PostAsJsonAsync(
            $"/api/hotels/{hotel.Id}/reviews",
            new CreateHotelReviewDto { Rating = 5, Comment = "Admin review." });
        var anonymousReviewResponse = await Client.PostAsJsonAsync(
            $"/api/hotels/{hotel.Id}/reviews",
            new CreateHotelReviewDto { Rating = 5, Comment = "Anonymous review." });
        adminReviewResponse.StatusCode.Should().Be(HttpStatusCode.Forbidden);
        anonymousReviewResponse.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task Customer_IsNotEligibleForFutureApprovedOrUnapprovedStay()
    {
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client);
        var roomType = await CreateRoomTypeAsync(admin.Client, hotel.Id);
        var room = await CreateRoomAsync(admin.Client, roomType.Id);
        var customer = await RegisterCustomerAsync();
        var futureCheckIn = DateTime.UtcNow.Date.AddDays(5);

        await SeedBookingAsync(
            customer.User.Id,
            hotel.Id,
            room.Id,
            BookingStatus.Approved,
            futureCheckIn,
            futureCheckIn.AddDays(2));

        var futureEligibility = await customer.Client.GetAsync(
            $"/api/hotels/{hotel.Id}/reviews/eligibility");
        futureEligibility.StatusCode.Should().Be(HttpStatusCode.OK);
        (await ReadJsonAsync<bool>(futureEligibility)).Should().BeFalse();

        await SeedBookingAsync(
            customer.User.Id,
            hotel.Id,
            room.Id,
            BookingStatus.Submitted,
            DateTime.UtcNow.Date.AddDays(-5),
            DateTime.UtcNow.Date.AddDays(-1));

        var unapprovedEligibility = await customer.Client.GetAsync(
            $"/api/hotels/{hotel.Id}/reviews/eligibility");
        unapprovedEligibility.StatusCode.Should().Be(HttpStatusCode.OK);
        (await ReadJsonAsync<bool>(unapprovedEligibility)).Should().BeFalse();
    }

    [Fact]
    public async Task Customer_CannotReviewHotelUsingAnotherUsersCompletedBooking()
    {
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client);
        var roomType = await CreateRoomTypeAsync(admin.Client, hotel.Id);
        var room = await CreateRoomAsync(admin.Client, roomType.Id);
        var bookingOwner = await RegisterCustomerAsync();
        var otherCustomer = await RegisterCustomerAsync();
        await SeedCompletedApprovedBookingAsync(
            bookingOwner.User.Id,
            hotel.Id,
            room.Id);

        var response = await otherCustomer.Client.PostAsJsonAsync(
            $"/api/hotels/{hotel.Id}/reviews",
            new CreateHotelReviewDto
            {
                Rating = 4,
                Comment = "I did not stay here."
            });

        response.StatusCode.Should().Be(HttpStatusCode.Conflict);
        var reviewsResponse = await Client.GetAsync(
            $"/api/hotels/{hotel.Id}/reviews");
        (await ReadJsonAsync<List<HotelReviewDto>>(reviewsResponse)).Should().BeEmpty();
    }

    [Fact]
    public async Task ReviewEndpoint_RejectsInvalidInputAndUnknownHotel()
    {
        var customer = await RegisterCustomerAsync();
        var hotelId = Guid.NewGuid();

        var invalidReviewResponse = await customer.Client.PostAsJsonAsync(
            $"/api/hotels/{hotelId}/reviews",
            new CreateHotelReviewDto
            {
                Rating = 6,
                Comment = ""
            });
        invalidReviewResponse.StatusCode.Should().Be(HttpStatusCode.BadRequest);

        var unknownHotelResponse = await customer.Client.PostAsJsonAsync(
            $"/api/hotels/{hotelId}/reviews",
            new CreateHotelReviewDto
            {
                Rating = 4,
                Comment = "Valid review."
            });
        unknownHotelResponse.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }
}
