using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using Rezerv.Application.DTOs.Hotel;
using Rezerv.Application.DTOs.HotelManager;
using Rezerv.Application.DTOs.Room;
using Rezerv.Application.DTOs.RoomType;
using Rezerv.IntegrationTests.Infrastructure;

namespace Rezerv.IntegrationTests;

[Collection(PostgreSqlCollection.Name)]
public sealed class HotelAndRoomEndpointTests : ApiIntegrationTestBase
{
    public HotelAndRoomEndpointTests(PostgreSqlFixture postgres)
        : base(postgres)
    {
    }

    [Fact]
    public async Task Admin_CreatesRetrievesUpdatesAndSearchesHotelsWithPagination()
    {
        var admin = await LoginAdminAsync();
        var hotel = await CreateHotelAsync(admin.Client, "Integration Hotel One");
        var secondHotel = await CreateHotelAsync(admin.Client, "Integration Hotel Two");

        hotel.Name.Should().Be("Integration Hotel One");

        var allResponse = await Client.GetAsync("/api/hotels");
        allResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        var hotels = await ReadJsonAsync<
            Rezerv.Application.DTOs.Common.PaginatedResultDto<
                Rezerv.Application.DTOs.Hotel.HotelDto>>(allResponse);
        hotels.Items.Should().HaveCount(2);
        hotels.Page.Should().Be(1);
        hotels.PageSize.Should().Be(12);
        hotels.TotalCount.Should().Be(2);
        hotels.TotalPages.Should().Be(1);
        hotels.Items.Select(item => item.Id).Should().Contain(hotel.Id);
        hotels.Items.Select(item => item.Id).Should().Contain(secondHotel.Id);

        var detailsResponse = await Client.GetAsync($"/api/hotels/{hotel.Id}");
        detailsResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        (await ReadJsonAsync<Rezerv.Application.DTOs.Hotel.HotelDto>(detailsResponse))
            .Id.Should().Be(hotel.Id);

        var updateResponse = await admin.Client.PutAsJsonAsync(
            $"/api/hotels/{hotel.Id}",
            new UpdateHotelDto
            {
                Name = "Updated Integration Hotel",
                Description = "Updated by the administrator.",
                Address = "2 Test Road",
                City = "Test City",
                Country = "Test Country",
                StarRating = 5
            });
        updateResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        (await ReadJsonAsync<Rezerv.Application.DTOs.Hotel.HotelDto>(updateResponse))
            .Name.Should().Be("Updated Integration Hotel");

        var searchResponse = await Client.GetAsync(
            "/api/hotels/search?City=Test%20City&Page=1&PageSize=1");
        searchResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        var page = await ReadJsonAsync<
            Rezerv.Application.DTOs.Common.PaginatedResultDto<
                Rezerv.Application.DTOs.Hotel.HotelDto>>(searchResponse);
        page.Items.Should().ContainSingle();
        page.Page.Should().Be(1);
        page.PageSize.Should().Be(1);
        page.TotalCount.Should().Be(2);
        page.TotalPages.Should().Be(2);

        var invalidPageResponse = await Client.GetAsync(
            "/api/hotels/search?Page=0&PageSize=101");
        invalidPageResponse.StatusCode.Should().Be(HttpStatusCode.BadRequest);

        var deactivateResponse = await admin.Client.PutAsync(
            $"/api/hotels/{secondHotel.Id}/deactivate",
            null);
        deactivateResponse.StatusCode.Should().Be(HttpStatusCode.NoContent);

        var publicResponse = await Client.GetAsync("/api/hotels");
        publicResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        var publicPage = await ReadJsonAsync<
            Rezerv.Application.DTOs.Common.PaginatedResultDto<
                Rezerv.Application.DTOs.Hotel.HotelDto>>(publicResponse);
        publicPage.Items.Should().ContainSingle();
        publicPage.Items.Should().NotContain(item => item.Id == secondHotel.Id);
        publicPage.TotalCount.Should().Be(1);

        var managementResponse = await admin.Client.GetAsync("/api/hotels/my-hotels");
        managementResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        var managementHotels = await ReadJsonAsync<
            List<Rezerv.Application.DTOs.Hotel.HotelDto>>(managementResponse);
        managementHotels.Should().Contain(item => item.Id == secondHotel.Id);
    }

    [Fact]
    public async Task HotelAndRoomRoutes_EnforceRoleAndHotelManagerOwnershipRules()
    {
        var admin = await LoginAdminAsync();
        var managedHotel = await CreateHotelAsync(admin.Client, "Managed Hotel");
        var otherHotel = await CreateHotelAsync(admin.Client, "Other Hotel");
        var manager = await CreateHotelManagerAsync(admin.Client, managedHotel.Id);
        var customer = await RegisterCustomerAsync();

        var anonymousHotelCreate = await Client.PostAsJsonAsync(
            "/api/hotels",
            ValidHotelDto("Anonymous Hotel"));
        var customerHotelCreate = await customer.Client.PostAsJsonAsync(
            "/api/hotels",
            ValidHotelDto("Customer Hotel"));
        var managerHotelCreate = await manager.Client.PostAsJsonAsync(
            "/api/hotels",
            ValidHotelDto("Manager Hotel"));

        anonymousHotelCreate.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        customerHotelCreate.StatusCode.Should().Be(HttpStatusCode.Forbidden);
        managerHotelCreate.StatusCode.Should().Be(HttpStatusCode.Forbidden);

        var managerHotelUpdate = await manager.Client.PutAsJsonAsync(
            $"/api/hotels/{managedHotel.Id}",
            ValidHotelUpdate("Manager Updated Hotel"));
        managerHotelUpdate.StatusCode.Should().Be(HttpStatusCode.OK);

        var otherHotelUpdate = await manager.Client.PutAsJsonAsync(
            $"/api/hotels/{otherHotel.Id}",
            ValidHotelUpdate("Unauthorized Update"));
        otherHotelUpdate.StatusCode.Should().Be(HttpStatusCode.Forbidden);

        var managedRoomType = await CreateRoomTypeAsync(
            manager.Client,
            managedHotel.Id);
        var managedRoom = await CreateRoomAsync(
            manager.Client,
            managedRoomType.Id,
            "M-101");
        managedRoom.RoomNumber.Should().Be("M-101");
        var roomTypeResponse = await Client.GetAsync(
            $"/api/roomtypes/{managedRoomType.Id}");
        roomTypeResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        var hotelRoomTypesResponse = await Client.GetAsync(
            $"/api/roomtypes/hotel/{managedHotel.Id}");
        hotelRoomTypesResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        (await ReadJsonAsync<List<Rezerv.Application.DTOs.RoomType.RoomTypeDto>>(
            hotelRoomTypesResponse)).Should().ContainSingle();

        var otherRoomType = await CreateRoomTypeAsync(admin.Client, otherHotel.Id);
        var otherRoom = await CreateRoomAsync(
            admin.Client,
            otherRoomType.Id,
            "A-201");
        var unauthorizedRoomUpdate = await manager.Client.PutAsJsonAsync(
            $"/api/rooms/{otherRoom.Id}",
            new UpdateRoomDto { RoomNumber = "M-201", Floor = 2 });
        unauthorizedRoomUpdate.StatusCode.Should().Be(HttpStatusCode.Forbidden);

        var customerRoomCreate = await customer.Client.PostAsJsonAsync(
            "/api/rooms",
            new CreateRoomDto
            {
                RoomTypeId = managedRoomType.Id,
                RoomNumber = "C-101",
                Floor = 1
            });
        var anonymousRoomCreate = await Client.PostAsJsonAsync(
            "/api/rooms",
            new CreateRoomDto
            {
                RoomTypeId = managedRoomType.Id,
                RoomNumber = "G-101",
                Floor = 1
            });
        customerRoomCreate.StatusCode.Should().Be(HttpStatusCode.Forbidden);
        anonymousRoomCreate.StatusCode.Should().Be(HttpStatusCode.Unauthorized);

        var invalidRoomCreate = await manager.Client.PostAsJsonAsync(
            "/api/rooms",
            new CreateRoomDto
            {
                RoomTypeId = managedRoomType.Id,
                RoomNumber = "M-102",
                Floor = -1
            });
        invalidRoomCreate.StatusCode.Should().Be(HttpStatusCode.BadRequest);

        var roomResponse = await Client.GetAsync($"/api/rooms/{managedRoom.Id}");
        roomResponse.StatusCode.Should().Be(HttpStatusCode.OK);
        var roomTypeRooms = await Client.GetAsync(
            $"/api/rooms/roomtype/{managedRoomType.Id}");
        roomTypeRooms.StatusCode.Should().Be(HttpStatusCode.OK);
        (await ReadJsonAsync<List<Rezerv.Application.DTOs.Room.RoomDto>>(
            roomTypeRooms)).Should().ContainSingle();
    }

    private static CreateHotelDto ValidHotelDto(string name) => new()
    {
        Name = name,
        Description = "Integration test hotel.",
        Address = "1 Test Road",
        City = "Test City",
        Country = "Test Country",
        StarRating = 4
    };

    private static UpdateHotelDto ValidHotelUpdate(string name) => new()
    {
        Name = name,
        Description = "Updated by an authorized manager.",
        Address = "2 Test Road",
        City = "Test City",
        Country = "Test Country",
        StarRating = 4
    };
}
