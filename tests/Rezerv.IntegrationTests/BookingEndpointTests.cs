using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using Rezerv.Application.DTOs.Booking;
using Rezerv.Application.DTOs.HotelManager;
using Rezerv.Domain.Enums;
using Rezerv.IntegrationTests.Infrastructure;

namespace Rezerv.IntegrationTests;

[Collection(PostgreSqlCollection.Name)]
public sealed class BookingEndpointTests : ApiIntegrationTestBase
{
    public BookingEndpointTests(PostgreSqlFixture postgres)
        : base(postgres)
    {
    }

    [Fact]
    public async Task Customer_CreatesRetrievesAndCancelsOwnBooking()
    {
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client);
        var roomType = await CreateRoomTypeAsync(admin.Client, hotel.Id);
        var room = await CreateRoomAsync(admin.Client, roomType.Id);
        var customer = await RegisterCustomerAsync();
        var booking = await CreateBookingAsync(
            customer.Client,
            hotel.Id,
            room.Id);

        booking.UserId.Should().Be(customer.User.Id);
        booking.Status.Should().Be(BookingStatus.Submitted);
        booking.PricePerNight.Should().Be(120);
        booking.TotalPrice.Should().Be(240);

        var getResponse = await customer.Client.GetAsync(
            $"/api/bookings/{booking.Id}");
        getResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        (await ReadJsonAsync<BookingDto>(getResponse)).Id.Should().Be(booking.Id);

        var anotherCustomer = await RegisterCustomerAsync();
        var otherUserResponse = await anotherCustomer.Client.GetAsync(
            $"/api/bookings/{booking.Id}");
        otherUserResponse.StatusCode.Should().Be(HttpStatusCode.Forbidden);

        var myBookingsResponse = await customer.Client.GetAsync(
            "/api/bookings/my-bookings");
        myBookingsResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        (await ReadJsonAsync<List<BookingDto>>(myBookingsResponse))
            .Should().ContainSingle().Which.Id.Should().Be(booking.Id);

        var cancelResponse = await customer.Client.PutAsync(
            $"/api/bookings/{booking.Id}/cancel",
            content: null);
        cancelResponse.StatusCode.Should().Be(HttpStatusCode.NoContent);

        var cancelledResponse = await customer.Client.GetAsync(
            $"/api/bookings/{booking.Id}");
        (await ReadJsonAsync<BookingDto>(cancelledResponse))
            .Status.Should().Be(BookingStatus.Cancelled);

        var anotherOwnerCancel = await anotherCustomer.Client.PutAsync(
            $"/api/bookings/{booking.Id}/cancel",
            content: null);
        anotherOwnerCancel.StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task HotelManager_ApprovesAndRejectsBookingsWhileCustomerIsForbidden()
    {
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client);
        var manager = await CreateHotelManagerAsync(admin.Client, hotel.Id);
        var roomType = await CreateRoomTypeAsync(admin.Client, hotel.Id);
        var firstRoom = await CreateRoomAsync(admin.Client, roomType.Id, "B-101");
        var secondRoom = await CreateRoomAsync(admin.Client, roomType.Id, "B-102");
        var customer = await RegisterCustomerAsync();
        var bookingToApprove = await CreateBookingAsync(
            customer.Client,
            hotel.Id,
            firstRoom.Id);
        await MarkBookingAsPaidAsync(bookingToApprove.Id);

        var forbiddenApproval = await customer.Client.PutAsync(
            $"/api/bookings/{bookingToApprove.Id}/approve",
            content: null);
        forbiddenApproval.StatusCode.Should().Be(HttpStatusCode.Forbidden);

        var approvalResponse = await manager.Client.PutAsync(
            $"/api/bookings/{bookingToApprove.Id}/approve",
            content: null);
        approvalResponse.StatusCode.Should().Be(HttpStatusCode.NoContent);

        var approvedResponse = await customer.Client.GetAsync(
            $"/api/bookings/{bookingToApprove.Id}");
        (await ReadJsonAsync<BookingDto>(approvedResponse))
            .Status.Should().Be(BookingStatus.Approved);

        var approvedCancelResponse = await customer.Client.PutAsync(
            $"/api/bookings/{bookingToApprove.Id}/cancel",
            content: null);
        approvedCancelResponse.StatusCode.Should().Be(HttpStatusCode.NoContent);
        var cancelledApprovedBooking = await customer.Client.GetAsync(
            $"/api/bookings/{bookingToApprove.Id}");
        var cancelledBooking = await ReadJsonAsync<BookingDto>(
            cancelledApprovedBooking);
        cancelledBooking.Status.Should().Be(BookingStatus.Cancelled);
        cancelledBooking.PaymentStatus.Should().Be(PaymentStatus.Refunded);

        var bookingToReject = await CreateBookingAsync(
            customer.Client,
            hotel.Id,
            secondRoom.Id);
        var rejectionResponse = await manager.Client.PutAsync(
            $"/api/bookings/{bookingToReject.Id}/reject",
            content: null);
        rejectionResponse.StatusCode.Should().Be(HttpStatusCode.NoContent);

        var rejectedResponse = await customer.Client.GetAsync(
            $"/api/bookings/{bookingToReject.Id}");
        (await ReadJsonAsync<BookingDto>(rejectedResponse))
            .Status.Should().Be(BookingStatus.Rejected);

        var hotelBookingsResponse = await manager.Client.GetAsync(
            $"/api/bookings/hotel/{hotel.Id}");
        hotelBookingsResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        (await ReadJsonAsync<List<BookingDto>>(hotelBookingsResponse))
            .Should().HaveCount(2);

        var otherHotel = await CreateHotelAsync(admin.Client);
        var otherRoomType = await CreateRoomTypeAsync(admin.Client, otherHotel.Id);
        var otherRoom = await CreateRoomAsync(admin.Client, otherRoomType.Id);
        var otherHotelBooking = await CreateBookingAsync(
            customer.Client,
            otherHotel.Id,
            otherRoom.Id);
        var crossHotelApproval = await manager.Client.PutAsync(
            $"/api/bookings/{otherHotelBooking.Id}/approve",
            content: null);
        crossHotelApproval.StatusCode.Should().Be(HttpStatusCode.Forbidden);
        (await ReadJsonAsync<BookingDto>(await customer.Client.GetAsync(
            $"/api/bookings/{otherHotelBooking.Id}")))
            .Status.Should().Be(BookingStatus.Submitted);
    }

    [Fact]
    public async Task BookingEndpoint_RejectsInvalidRequestsAndOverlappingReservations()
    {
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client);
        var roomType = await CreateRoomTypeAsync(admin.Client, hotel.Id);
        var room = await CreateRoomAsync(admin.Client, roomType.Id);
        var customer = await RegisterCustomerAsync();
        var anotherCustomer = await RegisterCustomerAsync();
        var startDate = DateTime.UtcNow.Date.AddDays(10);

        var invalidDateResponse = await customer.Client.PostAsJsonAsync(
            "/api/bookings",
            new CreateBookingDto
            {
                HotelId = hotel.Id,
                RoomId = room.Id,
                CheckIn = DateTime.UtcNow.Date.AddDays(-1),
                CheckOut = DateTime.UtcNow.Date,
                NumberOfGuests = 1
            });
        invalidDateResponse.StatusCode.Should().Be(HttpStatusCode.BadRequest);

        var overCapacityResponse = await customer.Client.PostAsJsonAsync(
            "/api/bookings",
            new CreateBookingDto
            {
                HotelId = hotel.Id,
                RoomId = room.Id,
                CheckIn = startDate,
                CheckOut = startDate.AddDays(2),
                NumberOfGuests = 3
            });
        overCapacityResponse.StatusCode.Should().Be(HttpStatusCode.BadRequest);

        await CreateBookingAsync(
            customer.Client,
            hotel.Id,
            room.Id,
            startDate,
            startDate.AddDays(2));

        var overlappingResponse = await anotherCustomer.Client.PostAsJsonAsync(
            "/api/bookings",
            new CreateBookingDto
            {
                HotelId = hotel.Id,
                RoomId = room.Id,
                CheckIn = startDate.AddDays(1),
                CheckOut = startDate.AddDays(3),
                NumberOfGuests = 1
            });
        overlappingResponse.StatusCode.Should().Be(HttpStatusCode.Conflict);

        var manager = await CreateHotelManagerAsync(admin.Client, hotel.Id);
        var managerBookingResponse = await manager.Client.PostAsJsonAsync(
            "/api/bookings",
            new CreateBookingDto
            {
                HotelId = hotel.Id,
                RoomId = room.Id,
                CheckIn = startDate.AddDays(5),
                CheckOut = startDate.AddDays(6),
                NumberOfGuests = 1
            });
        var anonymousBookingResponse = await Client.PostAsJsonAsync(
            "/api/bookings",
            new CreateBookingDto
            {
                HotelId = hotel.Id,
                RoomId = room.Id,
                CheckIn = startDate.AddDays(5),
                CheckOut = startDate.AddDays(6),
                NumberOfGuests = 1
            });

        managerBookingResponse.StatusCode.Should().Be(HttpStatusCode.Forbidden);
        anonymousBookingResponse.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task ConcurrentCustomers_CannotReserveTheSameRoomForOverlappingDates()
    {
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client);
        var roomType = await CreateRoomTypeAsync(admin.Client, hotel.Id);
        var room = await CreateRoomAsync(admin.Client, roomType.Id);
        var customerOne = await RegisterCustomerAsync();
        var customerTwo = await RegisterCustomerAsync();
        var startDate = DateTime.UtcNow.Date.AddDays(10);

        var request = new CreateBookingDto
        {
            HotelId = hotel.Id,
            RoomId = room.Id,
            CheckIn = startDate,
            CheckOut = startDate.AddDays(3),
            NumberOfGuests = 1
        };

        var responses = await Task.WhenAll(
            customerOne.Client.PostAsJsonAsync("/api/bookings", request),
            customerTwo.Client.PostAsJsonAsync("/api/bookings", request));

        responses.Count(response =>
            response.StatusCode == HttpStatusCode.Created).Should().Be(1);
        responses.Count(response =>
            response.StatusCode == HttpStatusCode.Conflict).Should().Be(1);
    }

    [Fact]
    public async Task Admin_CanApproveBookingWithoutHotelManagerAssignment()
    {
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client);
        var roomType = await CreateRoomTypeAsync(admin.Client, hotel.Id);
        var room = await CreateRoomAsync(admin.Client, roomType.Id);
        var customer = await RegisterCustomerAsync();
        var booking = await CreateBookingAsync(
            customer.Client,
            hotel.Id,
            room.Id);
        await MarkBookingAsPaidAsync(booking.Id);

        var response = await admin.Client.PutAsync(
            $"/api/bookings/{booking.Id}/approve",
            content: null);

        response.StatusCode.Should().Be(HttpStatusCode.NoContent);
    }
}
