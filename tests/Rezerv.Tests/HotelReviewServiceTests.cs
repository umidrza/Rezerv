using FluentAssertions;
using Moq;
using Rezerv.Application.DTOs.HotelReview;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Services;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;

namespace Rezerv.Tests;

public sealed class HotelReviewServiceTests
{
    [Fact]
    public async Task CreateReviewAsync_StoresTrimmedReviewAfterCompletedApprovedStay()
    {
        var hotelId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var reviewRepository = new Mock<IHotelReviewRepository>();
        var bookingRepository = new Mock<IBookingRepository>();
        var hotelRepository = new Mock<IHotelRepository>();
        var userRepository = new Mock<IUserRepository>();
        hotelRepository.Setup(x => x.GetByIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(CreateHotel(hotelId));
        bookingRepository.Setup(x => x.GetByUserIdAsync(
                userId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Booking>
            {
                new()
                {
                    Id = Guid.NewGuid(),
                    HotelId = hotelId,
                    CheckOut = DateTime.UtcNow.AddDays(-1),
                    Status = BookingStatus.Approved
                }
            });
        reviewRepository.Setup(x => x.ExistsAsync(
                hotelId,
                userId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);
        userRepository.Setup(x => x.GetFullNamesByIdsAsync(
                It.IsAny<IEnumerable<Guid>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Dictionary<Guid, string> { [userId] = "Avery Guest" });
        HotelReview? savedReview = null;
        reviewRepository.Setup(x => x.AddAsync(
                It.IsAny<HotelReview>(),
                It.IsAny<CancellationToken>()))
            .Callback<HotelReview, CancellationToken>((review, _) => savedReview = review)
            .Returns(Task.CompletedTask);
        var service = new HotelReviewService(
            reviewRepository.Object,
            bookingRepository.Object,
            hotelRepository.Object,
            userRepository.Object);

        var result = await service.CreateReviewAsync(
            hotelId,
            userId,
            new CreateHotelReviewDto { Rating = 5, Comment = "  Great stay!  " });

        result.Comment.Should().Be("Great stay!");
        result.UserName.Should().Be("Avery Guest");
        result.HotelId.Should().Be(hotelId);
        result.UserId.Should().Be(userId);
        savedReview!.Rating.Should().Be(5);
        savedReview.HotelId.Should().Be(hotelId);
        savedReview.UserId.Should().Be(userId);
        savedReview.Comment.Should().Be("Great stay!");
        savedReview.CreatedAt.Kind.Should().Be(DateTimeKind.Utc);
        savedReview.CreatedAt.Should().BeOnOrBefore(DateTime.UtcNow);
    }

    [Fact]
    public async Task CreateReviewAsync_RejectsDuplicateReview()
    {
        var (service, reviewRepository, hotelRepository, bookingRepository) =
            CreateReviewService();
        var hotelId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        hotelRepository.Setup(x => x.GetByIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(CreateHotel(hotelId));
        bookingRepository.Setup(x => x.GetByUserIdAsync(
                userId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(CompletedBooking(hotelId));
        reviewRepository.Setup(x => x.ExistsAsync(
                hotelId,
                userId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        var action = () => service.CreateReviewAsync(
            hotelId,
            userId,
            new CreateHotelReviewDto { Rating = 4, Comment = "Good" });

        await action.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*already reviewed*");
        reviewRepository.Verify(x => x.AddAsync(
            It.IsAny<HotelReview>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData(0, "Nice")]
    [InlineData(6, "Nice")]
    [InlineData(5, "  ")]
    public async Task CreateReviewAsync_RejectsInvalidRatingOrEmptyComment(
        int rating,
        string comment)
    {
        var (service, reviewRepository, _, _) = CreateReviewService();

        var action = () => service.CreateReviewAsync(
            Guid.NewGuid(),
            Guid.NewGuid(),
            new CreateHotelReviewDto { Rating = rating, Comment = comment });

        await action.Should().ThrowAsync<ArgumentException>();
        reviewRepository.Verify(x => x.AddAsync(
            It.IsAny<HotelReview>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CreateReviewAsync_RejectsCommentLongerThanSupportedLimit()
    {
        var (service, reviewRepository, hotelRepository, _) = CreateReviewService();

        var action = () => service.CreateReviewAsync(
            Guid.NewGuid(),
            Guid.NewGuid(),
            new CreateHotelReviewDto
            {
                Rating = 5,
                Comment = new string('a', 1001)
            });

        await action.Should().ThrowAsync<ArgumentException>()
            .WithMessage("Review cannot exceed 1000 characters.");
        hotelRepository.Verify(x => x.GetByIdAsync(
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Never);
        reviewRepository.Verify(x => x.AddAsync(
            It.IsAny<HotelReview>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CreateReviewAsync_RejectsWhenHotelDoesNotExist()
    {
        var (service, reviewRepository, hotelRepository, bookingRepository) =
            CreateReviewService();
        hotelRepository.Setup(x => x.GetByIdAsync(
                It.IsAny<Guid>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((Hotel?)null);

        var action = () => service.CreateReviewAsync(
            Guid.NewGuid(),
            Guid.NewGuid(),
            new CreateHotelReviewDto { Rating = 5, Comment = "Great stay." });

        await action.Should().ThrowAsync<KeyNotFoundException>()
            .WithMessage("Hotel not found.");
        bookingRepository.Verify(x => x.GetByUserIdAsync(
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Never);
        reviewRepository.Verify(x => x.ExistsAsync(
            It.IsAny<Guid>(),
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Never);
        reviewRepository.Verify(x => x.AddAsync(
            It.IsAny<HotelReview>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CreateReviewAsync_RejectsWithoutUsersOwnCompletedApprovedBooking()
    {
        var (service, reviewRepository, hotelRepository, bookingRepository) =
            CreateReviewService();
        var hotelId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        hotelRepository.Setup(x => x.GetByIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(CreateHotel(hotelId));
        bookingRepository.Setup(x => x.GetByUserIdAsync(
                userId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Booking>
            {
                new()
                {
                    Id = Guid.NewGuid(),
                    HotelId = Guid.NewGuid(),
                    CheckOut = DateTime.UtcNow.AddDays(-1),
                    Status = BookingStatus.Approved
                },
                new()
                {
                    Id = Guid.NewGuid(),
                    HotelId = hotelId,
                    CheckOut = DateTime.UtcNow.AddDays(-1),
                    Status = BookingStatus.Submitted
                },
                new()
                {
                    Id = Guid.NewGuid(),
                    HotelId = hotelId,
                    CheckOut = DateTime.UtcNow.AddDays(1),
                    Status = BookingStatus.Approved
                }
            });

        var action = () => service.CreateReviewAsync(
            hotelId,
            userId,
            new CreateHotelReviewDto { Rating = 4, Comment = "Good stay." });

        await action.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*completing an approved booking*");
        bookingRepository.Verify(x => x.GetByUserIdAsync(
            userId,
            It.IsAny<CancellationToken>()), Times.Once);
        reviewRepository.Verify(x => x.ExistsAsync(
            It.IsAny<Guid>(),
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Never);
        reviewRepository.Verify(x => x.AddAsync(
            It.IsAny<HotelReview>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CanReviewHotelAsync_ReturnsFalseForFutureOrUnapprovedStay()
    {
        var (service, _, hotelRepository, bookingRepository) = CreateReviewService();
        var hotelId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        hotelRepository.Setup(x => x.GetByIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(CreateHotel(hotelId));
        bookingRepository.Setup(x => x.GetByUserIdAsync(
                userId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Booking>
            {
                new()
                {
                    Id = Guid.NewGuid(),
                    HotelId = hotelId,
                    CheckOut = DateTime.UtcNow.AddDays(1),
                    Status = BookingStatus.Approved
                },
                new()
                {
                    Id = Guid.NewGuid(),
                    HotelId = hotelId,
                    CheckOut = DateTime.UtcNow.AddDays(-1),
                    Status = BookingStatus.Submitted
                }
            });

        var canReview = await service.CanReviewHotelAsync(hotelId, userId);

        canReview.Should().BeFalse();
    }

    [Fact]
    public async Task CanReviewHotelAsync_ReturnsTrueForEligibleUser()
    {
        var (service, reviewRepository, hotelRepository, bookingRepository) =
            CreateReviewService();
        var hotelId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        hotelRepository.Setup(x => x.GetByIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(CreateHotel(hotelId));
        reviewRepository.Setup(x => x.ExistsAsync(
                hotelId,
                userId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);
        bookingRepository.Setup(x => x.GetByUserIdAsync(
                userId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(CompletedBooking(hotelId));

        var canReview = await service.CanReviewHotelAsync(hotelId, userId);

        canReview.Should().BeTrue();
        reviewRepository.Verify(x => x.ExistsAsync(
            hotelId,
            userId,
            It.IsAny<CancellationToken>()), Times.Once);
        bookingRepository.Verify(x => x.GetByUserIdAsync(
            userId,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CanReviewHotelAsync_ReturnsFalseWhenUserAlreadyReviewed()
    {
        var (service, reviewRepository, hotelRepository, bookingRepository) =
            CreateReviewService();
        var hotelId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        hotelRepository.Setup(x => x.GetByIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(CreateHotel(hotelId));
        reviewRepository.Setup(x => x.ExistsAsync(
                hotelId,
                userId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        var canReview = await service.CanReviewHotelAsync(hotelId, userId);

        canReview.Should().BeFalse();
        bookingRepository.Verify(x => x.GetByUserIdAsync(
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CanReviewHotelAsync_ReturnsFalseForUnknownHotel()
    {
        var (service, reviewRepository, hotelRepository, bookingRepository) =
            CreateReviewService();
        hotelRepository.Setup(x => x.GetByIdAsync(
                It.IsAny<Guid>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((Hotel?)null);

        var canReview = await service.CanReviewHotelAsync(
            Guid.NewGuid(),
            Guid.NewGuid());

        canReview.Should().BeFalse();
        reviewRepository.Verify(x => x.ExistsAsync(
            It.IsAny<Guid>(),
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Never);
        bookingRepository.Verify(x => x.GetByUserIdAsync(
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CanReviewHotelAsync_RequiresCompletedBookingAtRequestedHotelForCurrentUser()
    {
        var (service, reviewRepository, hotelRepository, bookingRepository) =
            CreateReviewService();
        var hotelId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        hotelRepository.Setup(x => x.GetByIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(CreateHotel(hotelId));
        reviewRepository.Setup(x => x.ExistsAsync(
                hotelId,
                userId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);
        bookingRepository.Setup(x => x.GetByUserIdAsync(
                userId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(CompletedBooking(Guid.NewGuid()));

        var canReview = await service.CanReviewHotelAsync(hotelId, userId);

        canReview.Should().BeFalse();
        bookingRepository.Verify(x => x.GetByUserIdAsync(
            userId,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetHotelReviewsAsync_ReturnsReviewsWithResolvedUserNames()
    {
        var hotelId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var hotelRepository = new Mock<IHotelRepository>();
        var reviewRepository = new Mock<IHotelReviewRepository>();
        var userRepository = new Mock<IUserRepository>();
        hotelRepository.Setup(x => x.GetByIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(CreateHotel(hotelId));
        reviewRepository.Setup(x => x.GetByHotelIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<HotelReview>
            {
                new()
                {
                    Id = Guid.NewGuid(),
                    HotelId = hotelId,
                    UserId = userId,
                    Rating = 4,
                    Comment = "Comfortable stay.",
                    CreatedAt = DateTime.UtcNow
                }
            });
        userRepository.Setup(x => x.GetFullNamesByIdsAsync(
                It.Is<IEnumerable<Guid>>(ids => ids.Contains(userId)),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Dictionary<Guid, string> { [userId] = "Avery Guest" });
        var service = new HotelReviewService(
            reviewRepository.Object,
            new Mock<IBookingRepository>().Object,
            hotelRepository.Object,
            userRepository.Object);

        var result = await service.GetHotelReviewsAsync(hotelId);

        result.Should().ContainSingle()
            .Which.UserName.Should().Be("Avery Guest");
        result[0].HotelId.Should().Be(hotelId);
        result[0].UserId.Should().Be(userId);
        result[0].Rating.Should().Be(4);
        result[0].Comment.Should().Be("Comfortable stay.");
    }

    [Fact]
    public async Task GetHotelReviewsAsync_ReturnsEmptyListForHotelWithoutReviews()
    {
        var hotelId = Guid.NewGuid();
        var hotelRepository = new Mock<IHotelRepository>();
        var reviewRepository = new Mock<IHotelReviewRepository>();
        var userRepository = new Mock<IUserRepository>();
        hotelRepository.Setup(x => x.GetByIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(CreateHotel(hotelId));
        reviewRepository.Setup(x => x.GetByHotelIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<HotelReview>());
        userRepository.Setup(x => x.GetFullNamesByIdsAsync(
                It.IsAny<IEnumerable<Guid>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Dictionary<Guid, string>());
        var service = new HotelReviewService(
            reviewRepository.Object,
            new Mock<IBookingRepository>().Object,
            hotelRepository.Object,
            userRepository.Object);

        var result = await service.GetHotelReviewsAsync(hotelId);

        result.Should().BeEmpty();
        reviewRepository.Verify(x => x.GetByHotelIdAsync(
            hotelId,
            It.IsAny<CancellationToken>()), Times.Once);
        userRepository.Verify(x => x.GetFullNamesByIdsAsync(
            It.Is<IEnumerable<Guid>>(ids => !ids.Any()),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetHotelReviewsAsync_UsesFallbackNameWhenReviewAuthorIsMissing()
    {
        var hotelId = Guid.NewGuid();
        var userId = Guid.NewGuid();
        var hotelRepository = new Mock<IHotelRepository>();
        var reviewRepository = new Mock<IHotelReviewRepository>();
        var userRepository = new Mock<IUserRepository>();
        hotelRepository.Setup(x => x.GetByIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(CreateHotel(hotelId));
        reviewRepository.Setup(x => x.GetByHotelIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<HotelReview>
            {
                new()
                {
                    Id = Guid.NewGuid(),
                    HotelId = hotelId,
                    UserId = userId,
                    Rating = 3,
                    Comment = "Comfortable.",
                    CreatedAt = DateTime.UtcNow
                }
            });
        userRepository.Setup(x => x.GetFullNamesByIdsAsync(
                It.IsAny<IEnumerable<Guid>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Dictionary<Guid, string>());
        var service = new HotelReviewService(
            reviewRepository.Object,
            new Mock<IBookingRepository>().Object,
            hotelRepository.Object,
            userRepository.Object);

        var result = await service.GetHotelReviewsAsync(hotelId);

        result.Should().ContainSingle()
            .Which.UserName.Should().Be("Unknown");
    }

    [Fact]
    public async Task GetHotelReviewsAsync_ThrowsWhenHotelDoesNotExist()
    {
        var hotelRepository = new Mock<IHotelRepository>();
        var reviewRepository = new Mock<IHotelReviewRepository>();
        hotelRepository.Setup(x => x.GetByIdAsync(
                It.IsAny<Guid>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((Hotel?)null);
        var service = new HotelReviewService(
            reviewRepository.Object,
            new Mock<IBookingRepository>().Object,
            hotelRepository.Object,
            new Mock<IUserRepository>().Object);

        var action = () => service.GetHotelReviewsAsync(Guid.NewGuid());

        await action.Should().ThrowAsync<KeyNotFoundException>();
        reviewRepository.Verify(x => x.GetByHotelIdAsync(
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    private static (
        HotelReviewService Service,
        Mock<IHotelReviewRepository> ReviewRepository,
        Mock<IHotelRepository> HotelRepository,
        Mock<IBookingRepository> BookingRepository) CreateReviewService()
    {
        var reviewRepository = new Mock<IHotelReviewRepository>();
        var hotelRepository = new Mock<IHotelRepository>();
        var bookingRepository = new Mock<IBookingRepository>();
        var service = new HotelReviewService(
            reviewRepository.Object,
            bookingRepository.Object,
            hotelRepository.Object,
            new Mock<IUserRepository>().Object);
        return (service, reviewRepository, hotelRepository, bookingRepository);
    }

    private static List<Booking> CompletedBooking(Guid hotelId) =>
        new()
        {
            new Booking
            {
                Id = Guid.NewGuid(),
                HotelId = hotelId,
                CheckOut = DateTime.UtcNow.AddDays(-1),
                Status = BookingStatus.Approved
            }
        };

    private static Hotel CreateHotel(Guid id) => new()
    {
        Id = id,
        Name = "Review Hotel",
        Address = "1 Road",
        City = "City",
        Country = "Country"
    };
}
