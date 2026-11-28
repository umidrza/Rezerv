using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Rezerv.Domain.Entities;
using Rezerv.Infrastructure.Data;
using Rezerv.Infrastructure.Identity;
using Rezerv.Infrastructure.Repositories;

namespace Rezerv.Tests;

public sealed class HotelReviewRepositoryTests
{
    [Fact]
    public async Task GetAverageRatingAsync_ReturnsAverageAndZeroForHotelsWithoutReviews()
    {
        await using var database = await TestDatabase.CreateAsync();
        var reviewedHotel = CreateHotel();
        var unreviewedHotel = CreateHotel();
        database.Context.Hotels.AddRange(reviewedHotel, unreviewedHotel);
        database.Context.HotelReviews.AddRange(
            CreateReview(reviewedHotel.Id, 5),
            CreateReview(reviewedHotel.Id, 4),
            CreateReview(reviewedHotel.Id, 3));
        await database.Context.SaveChangesAsync();
        var repository = CreateRepository(database.Context);

        var average = await repository.GetAverageRatingAsync(reviewedHotel.Id);
        var count = await repository.GetReviewCountAsync(reviewedHotel.Id);
        var emptyAverage = await repository.GetAverageRatingAsync(unreviewedHotel.Id);
        var emptyCount = await repository.GetReviewCountAsync(unreviewedHotel.Id);

        average.Should().Be(4);
        count.Should().Be(3);
        emptyAverage.Should().Be(0);
        emptyCount.Should().Be(0);
    }

    [Fact]
    public async Task GetRatingsByHotelIdsAsync_ReturnsAverageAndCountPerReviewedHotel()
    {
        await using var database = await TestDatabase.CreateAsync();
        var firstHotel = CreateHotel();
        var secondHotel = CreateHotel();
        var unreviewedHotel = CreateHotel();
        database.Context.Hotels.AddRange(firstHotel, secondHotel, unreviewedHotel);
        database.Context.HotelReviews.AddRange(
            CreateReview(firstHotel.Id, 5),
            CreateReview(firstHotel.Id, 3),
            CreateReview(secondHotel.Id, 4));
        await database.Context.SaveChangesAsync();
        var repository = CreateRepository(database.Context);

        var ratings = await repository.GetRatingsByHotelIdsAsync(
            new[] { firstHotel.Id, secondHotel.Id, firstHotel.Id, unreviewedHotel.Id });

        ratings.Should().HaveCount(2);
        ratings[firstHotel.Id].AverageRating.Should().Be(4);
        ratings[firstHotel.Id].ReviewCount.Should().Be(2);
        ratings[secondHotel.Id].AverageRating.Should().Be(4);
        ratings[secondHotel.Id].ReviewCount.Should().Be(1);
        ratings.Should().NotContainKey(unreviewedHotel.Id);
    }

    private static HotelReviewRepository CreateRepository(ApplicationDbContext context) =>
        new(context, IdentityTestDoubles.CreateUserManager().Object);

    private static Hotel CreateHotel() => new()
    {
        Id = Guid.NewGuid(),
        Name = "Review Hotel",
        Address = "1 Hotel Road",
        City = "City",
        Country = "Country"
    };

    private static HotelReview CreateReview(Guid hotelId, int rating) => new()
    {
        Id = Guid.NewGuid(),
        HotelId = hotelId,
        UserId = Guid.NewGuid(),
        Rating = rating,
        Comment = "A review."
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
