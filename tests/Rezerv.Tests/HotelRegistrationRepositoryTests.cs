using System.Text.Json;
using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Rezerv.Application.DTOs.HotelRegistration;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Services;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;
using Rezerv.Infrastructure.Data;
using Rezerv.Infrastructure.Identity;
using Rezerv.Infrastructure.Repositories;

namespace Rezerv.Tests;

public sealed class HotelRegistrationRepositoryTests
{
    [Fact]
    public async Task GetByIdForManagerAsync_DoesNotReturnAnotherManagersDraft()
    {
        await using var database = await TestDatabase.CreateAsync();
        var ownerId = Guid.NewGuid();
        var otherManagerId = Guid.NewGuid();
        database.Context.Users.AddRange(
            new ApplicationUser
            {
                Id = ownerId,
                UserName = "owner",
                NormalizedUserName = "OWNER"
            },
            new ApplicationUser
            {
                Id = otherManagerId,
                UserName = "other-manager",
                NormalizedUserName = "OTHER-MANAGER"
            });
        var registration = new HotelRegistration
        {
            Id = Guid.NewGuid(),
            ManagerId = ownerId,
            Status = HotelRegistrationStatus.Draft,
            DraftDataJson = "{}",
            CreatedAt = DateTimeOffset.UtcNow,
            UpdatedAt = DateTimeOffset.UtcNow
        };
        database.Context.HotelRegistrations.Add(registration);
        await database.Context.SaveChangesAsync();
        var repository = new HotelRegistrationRepository(database.Context);

        var owned = await repository.GetByIdForManagerAsync(
            registration.Id,
            ownerId);
        var unowned = await repository.GetByIdForManagerAsync(
            registration.Id,
            otherManagerId);

        owned.Should().NotBeNull();
        unowned.Should().BeNull();
    }

    [Fact]
    public async Task ApproveAsync_PersistsHotelImagesAndManagerAssignmentTogether()
    {
        await using var database = await TestDatabase.CreateAsync();
        var managerId = Guid.NewGuid();
        database.Context.Users.Add(new ApplicationUser
        {
            Id = managerId,
            UserName = "hotel-manager",
            NormalizedUserName = "HOTEL-MANAGER",
            Email = "manager@example.com",
            NormalizedEmail = "MANAGER@EXAMPLE.COM"
        });
        var registration = new HotelRegistration
        {
            Id = Guid.NewGuid(),
            ManagerId = managerId,
            Status = HotelRegistrationStatus.PendingReview,
            DraftDataJson = JsonSerializer.Serialize(
                new HotelRegistrationDataDto
                {
                    Name = "Caspian View",
                    Description = "A waterfront property.",
                    HotelType = "Hotel",
                    StarRating = 4,
                    ContactEmail = "hello@example.com",
                    ContactPhone = "+994 12 555 0100",
                    Address = "1 Caspian Road",
                    City = "Baku",
                    Country = "Azerbaijan",
                    CheckInTime = "15:00",
                    CheckOutTime = "11:00",
                    CancellationPolicy = "Flexible",
                    Facilities = ["Wi-Fi"],
                    ImageUrls = ["https://images.example/caspian.jpg"]
                },
                new JsonSerializerOptions(JsonSerializerDefaults.Web)),
            CreatedAt = DateTimeOffset.UtcNow,
            UpdatedAt = DateTimeOffset.UtcNow
        };
        database.Context.HotelRegistrations.Add(registration);
        await database.Context.SaveChangesAsync();
        var service = new HotelRegistrationService(
            new HotelRegistrationRepository(database.Context),
            new Moq.Mock<IFileStorageService>().Object);

        var approved = await service.ApproveAsync(registration.Id);

        approved.Status.Should().Be(nameof(HotelRegistrationStatus.Approved));
        approved.HotelId.Should().NotBeNull();
        var persistedHotel = await database.Context.Hotels
            .Include(hotel => hotel.PrimaryImage)
            .SingleAsync(hotel => hotel.Id == approved.HotelId);
        persistedHotel.Name.Should().Be("Caspian View");
        persistedHotel.PrimaryImage.Should().NotBeNull();
        persistedHotel.PrimaryImage!.ImageUrl
            .Should().Be("https://images.example/caspian.jpg");
        (await database.Context.HotelManagers
            .SingleAsync(manager => manager.HotelId == persistedHotel.Id))
            .UserId.Should().Be(managerId);
        var persistedRegistration = await database.Context.HotelRegistrations
            .SingleAsync(item => item.Id == registration.Id);
        persistedRegistration.Status.Should().Be(HotelRegistrationStatus.Approved);
        persistedRegistration.HotelId.Should().Be(persistedHotel.Id);
    }

    [Fact]
    public async Task UpdateAsync_ReplacesHotelFacilities()
    {
        await using var database = await TestDatabase.CreateAsync();
        var hotel = new Hotel
        {
            Id = Guid.NewGuid(),
            Name = "Caspian View",
            Address = "1 Caspian Road",
            City = "Baku",
            Country = "Azerbaijan",
            StarRating = 4,
            Facilities =
            [
                new HotelFacility
                {
                    Id = Guid.NewGuid(),
                    Name = "Old Facility"
                }
            ]
        };
        database.Context.Hotels.Add(hotel);
        await database.Context.SaveChangesAsync();
        var repository = new HotelRepository(database.Context);
        var loadedHotel = await repository.GetByIdAsync(hotel.Id);
        loadedHotel.Should().NotBeNull();
        loadedHotel!.Facilities.Clear();
        loadedHotel.Facilities.Add(new HotelFacility
        {
            Id = Guid.NewGuid(),
            HotelId = hotel.Id,
            Name = "New Facility"
        });

        await repository.UpdateAsync(loadedHotel);

        var savedFacilities = await database.Context.HotelFacilities
            .Where(facility => facility.HotelId == hotel.Id)
            .Select(facility => facility.Name)
            .ToListAsync();
        savedFacilities.Should().ContainSingle().Which.Should().Be("New Facility");
    }

    private sealed class TestDatabase : IAsyncDisposable
    {
        private readonly SqliteConnection _connection;

        private TestDatabase(
            SqliteConnection connection,
            ApplicationDbContext context)
        {
            _connection = connection;
            Context = context;
        }

        public ApplicationDbContext Context { get; }

        public static async Task<TestDatabase> CreateAsync()
        {
            var connection = new SqliteConnection("Data Source=:memory:");
            await connection.OpenAsync();
            var options = new DbContextOptionsBuilder<ApplicationDbContext>()
                .UseSqlite(connection)
                .Options;
            var context = new ApplicationDbContext(options);
            await context.Database.EnsureCreatedAsync();
            return new TestDatabase(connection, context);
        }

        public async ValueTask DisposeAsync()
        {
            await Context.DisposeAsync();
            await _connection.DisposeAsync();
        }
    }
}
