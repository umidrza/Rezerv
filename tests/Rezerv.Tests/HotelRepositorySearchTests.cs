using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Rezerv.Application.DTOs.Hotel;
using Rezerv.Domain.Entities;
using Rezerv.Infrastructure.Data;
using Rezerv.Infrastructure.Repositories;

namespace Rezerv.Tests;

public sealed class HotelRepositorySearchTests
{
    [Fact]
    public async Task SearchAsync_FiltersActiveHotelsAndReturnsRequestedPage()
    {
        await using var database = await TestDatabase.CreateAsync();
        database.Context.Hotels.AddRange(
            CreateHotel("Alpha Paris", "Paris", 4),
            CreateHotel("Beta Paris", "Paris", 4),
            CreateHotel("Other Rating", "Paris", 3),
            CreateHotel("Other City", "Rome", 4),
            CreateHotel("Inactive Paris", "Paris", 4, isActive: false));
        await database.Context.SaveChangesAsync();
        var repository = new HotelRepository(database.Context);
        var filters = new SearchHotelsDto
        {
            City = "paris",
            Country = "france",
            StarRating = 4,
            SortBy = "Name",
            SortDescending = false,
            Page = 2,
            PageSize = 1
        };

        var hotels = await repository.SearchAsync(filters);
        var count = await repository.CountSearchResultsAsync(filters);

        hotels.Should().ContainSingle()
            .Which.Name.Should().Be("Beta Paris");
        count.Should().Be(2);
    }

    [Fact]
    public async Task SearchAsync_HidesInactiveHotelsEvenWithoutOtherFilters()
    {
        await using var database = await TestDatabase.CreateAsync();
        database.Context.Hotels.AddRange(
            CreateHotel("Active", "City", 3),
            CreateHotel("Inactive", "City", 3, isActive: false));
        await database.Context.SaveChangesAsync();
        var repository = new HotelRepository(database.Context);

        var hotels = await repository.SearchAsync(new SearchHotelsDto
        {
            Page = 1,
            PageSize = 10
        });

        hotels.Should().ContainSingle().Which.Name.Should().Be("Active");
        (await repository.CountSearchResultsAsync(new SearchHotelsDto
        {
            Page = 1,
            PageSize = 10
        })).Should().Be(1);
    }

    [Fact]
    public async Task GetAllAsync_IncludesInactiveHotelsForAuthorizedManagementFlows()
    {
        await using var database = await TestDatabase.CreateAsync();
        database.Context.Hotels.AddRange(
            CreateHotel("Active", "City", 3),
            CreateHotel("Inactive", "City", 3, isActive: false));
        await database.Context.SaveChangesAsync();
        var repository = new HotelRepository(database.Context);

        var hotels = await repository.GetAllAsync();

        hotels.Should().HaveCount(2);
        hotels.Should().Contain(hotel => hotel.Name == "Active");
        hotels.Should().Contain(hotel => hotel.Name == "Inactive");
    }

    private static Hotel CreateHotel(
        string name,
        string city,
        int stars,
        bool isActive = true) => new()
    {
        Id = Guid.NewGuid(),
        Name = name,
        Address = "1 Hotel Road",
        City = city,
        Country = city == "Paris" ? "France" : "Italy",
        StarRating = stars,
        IsActive = isActive
    };

    private sealed class TestDatabase : IAsyncDisposable
    {
        private readonly SqliteConnection _connection;

        private TestDatabase(SqliteConnection connection, ApplicationDbContext context)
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
