using FluentAssertions;
using Moq;
using Rezerv.Application.DTOs.Hotel;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Services;
using Rezerv.Domain.Entities;

namespace Rezerv.Tests;

public sealed class HotelServiceTests
{
    [Fact]
    public async Task CreateHotelAsync_SavesHotelAndMakesProvidedImagePrimary()
    {
        var hotelRepository = new Mock<IHotelRepository>();
        var imageRepository = new Mock<IHotelImageRepository>();
        var reviewRepository = new Mock<IHotelReviewRepository>();
        Hotel? savedHotel = null;
        hotelRepository.Setup(x => x.AddAsync(
                It.IsAny<Hotel>(),
                It.IsAny<CancellationToken>()))
            .Callback<Hotel, CancellationToken>((hotel, _) => savedHotel = hotel)
            .Returns(Task.CompletedTask);
        var service = new HotelService(
            hotelRepository.Object,
            imageRepository.Object,
            reviewRepository.Object);

        var result = await service.CreateHotelAsync(new CreateHotelDto
        {
            Name = "Seaside",
            Address = "1 Shore Road",
            City = "Bay City",
            Country = "Example",
            StarRating = 4,
            PrimaryImageUrl = "https://images.example/hotel.jpg"
        });

        result.Name.Should().Be("Seaside");
        result.PrimaryImageUrl.Should().Be("https://images.example/hotel.jpg");
        savedHotel.Should().NotBeNull();
        savedHotel!.IsActive.Should().BeTrue();
        savedHotel.PrimaryImageId.Should().NotBeNull();
        imageRepository.Verify(x => x.AddAsync(
            It.Is<HotelImage>(image =>
                image.HotelId == savedHotel.Id &&
                image.ImageUrl == "https://images.example/hotel.jpg"),
            It.IsAny<CancellationToken>()), Times.Once);
        hotelRepository.Verify(x => x.UpdateAsync(
            savedHotel,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CreateHotelAsync_RejectsInvalidStarRatingBeforePersistence()
    {
        var hotelRepository = new Mock<IHotelRepository>();
        var service = new HotelService(
            hotelRepository.Object,
            new Mock<IHotelImageRepository>().Object,
            new Mock<IHotelReviewRepository>().Object);

        var action = () => service.CreateHotelAsync(new CreateHotelDto
        {
            Name = "Invalid",
            Address = "1 Road",
            City = "City",
            Country = "Country",
            StarRating = 6
        });

        await action.Should().ThrowAsync<ArgumentException>();
        hotelRepository.Verify(x => x.AddAsync(
            It.IsAny<Hotel>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CreateHotelAsync_CreatesHotelWithoutPrimaryImage()
    {
        var (service, hotels, images, _) = CreateService();
        Hotel? savedHotel = null;
        hotels.Setup(x => x.AddAsync(
                It.IsAny<Hotel>(),
                It.IsAny<CancellationToken>()))
            .Callback<Hotel, CancellationToken>((hotel, _) => savedHotel = hotel)
            .Returns(Task.CompletedTask);
        var dto = ValidCreate();
        dto.Description = "A quiet place by the sea.";

        var result = await service.CreateHotelAsync(dto);

        result.Name.Should().Be(dto.Name);
        result.Description.Should().Be(dto.Description);
        result.Address.Should().Be(dto.Address);
        result.City.Should().Be(dto.City);
        result.Country.Should().Be(dto.Country);
        result.StarRating.Should().Be(dto.StarRating);
        result.IsActive.Should().BeTrue();
        result.PrimaryImageId.Should().BeNull();
        savedHotel.Should().NotBeNull();
        savedHotel!.Name.Should().Be(dto.Name);
        hotels.Verify(x => x.AddAsync(
            It.IsAny<Hotel>(),
            It.IsAny<CancellationToken>()), Times.Once);
        hotels.Verify(x => x.UpdateAsync(
            It.IsAny<Hotel>(),
            It.IsAny<CancellationToken>()), Times.Never);
        images.Verify(x => x.AddAsync(
            It.IsAny<HotelImage>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData("")]
    [InlineData("  ")]
    public async Task CreateHotelAsync_RejectsMissingName(string name)
    {
        var (service, hotels, _, _) = CreateService();
        var dto = ValidCreate();
        dto.Name = name;

        var action = () => service.CreateHotelAsync(dto);

        await action.Should().ThrowAsync<ArgumentException>()
            .WithMessage("Hotel name is required.");
        hotels.Verify(x => x.AddAsync(
            It.IsAny<Hotel>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(6)]
    public async Task CreateHotelAsync_RejectsStarRatingOutsideSupportedRange(
        int starRating)
    {
        var (service, hotels, _, _) = CreateService();
        var dto = ValidCreate();
        dto.StarRating = starRating;

        var action = () => service.CreateHotelAsync(dto);

        await action.Should().ThrowAsync<ArgumentException>()
            .WithMessage("Star rating must be between 1 and 5.");
        hotels.Verify(x => x.AddAsync(
            It.IsAny<Hotel>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData("not-a-url")]
    [InlineData("file:///private/hotel.jpg")]
    public async Task CreateHotelAsync_RejectsInvalidPrimaryImageUrl(string imageUrl)
    {
        var (service, hotels, images, _) = CreateService();
        var dto = ValidCreate();
        dto.PrimaryImageUrl = imageUrl;

        var action = () => service.CreateHotelAsync(dto);

        await action.Should().ThrowAsync<ArgumentException>();
        hotels.Verify(x => x.AddAsync(
            It.IsAny<Hotel>(),
            It.IsAny<CancellationToken>()), Times.Never);
        images.Verify(x => x.AddAsync(
            It.IsAny<HotelImage>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task UpdateHotelAsync_RejectsUnassignedManager()
    {
        var hotel = CreateHotel();
        var hotelRepository = new Mock<IHotelRepository>();
        hotelRepository.Setup(x => x.GetByIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);
        var service = new HotelService(
            hotelRepository.Object,
            new Mock<IHotelImageRepository>().Object,
            new Mock<IHotelReviewRepository>().Object);

        var action = () => service.UpdateHotelAsync(
            hotel.Id,
            ValidUpdate(),
            Guid.NewGuid(),
            isAdmin: false);

        await action.Should().ThrowAsync<UnauthorizedAccessException>();
        hotelRepository.Verify(x => x.UpdateAsync(
            It.IsAny<Hotel>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task UpdateHotelAsync_UpdatesHotelWhenCalledByAdmin()
    {
        var hotel = CreateHotel();
        var hotelRepository = new Mock<IHotelRepository>();
        hotelRepository.Setup(x => x.GetByIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);
        hotelRepository.Setup(x => x.UpdateAsync(
                hotel,
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);
        var service = new HotelService(
            hotelRepository.Object,
            new Mock<IHotelImageRepository>().Object,
            new Mock<IHotelReviewRepository>().Object);

        var result = await service.UpdateHotelAsync(
            hotel.Id,
            ValidUpdate(),
            Guid.NewGuid(),
            isAdmin: true);

        result.Name.Should().Be("Updated Hotel");
        hotel.Name.Should().Be("Updated Hotel");
        hotelRepository.Verify(x => x.UpdateAsync(
            hotel,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task UpdateHotelAsync_ThrowsWhenHotelDoesNotExist()
    {
        var (service, hotels, _, _) = CreateService();
        var hotelId = Guid.NewGuid();
        hotels.Setup(x => x.GetByIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((Hotel?)null);

        var action = () => service.UpdateHotelAsync(
            hotelId,
            ValidUpdate(),
            Guid.NewGuid(),
            isAdmin: true);

        await action.Should().ThrowAsync<KeyNotFoundException>()
            .WithMessage("Hotel not found.");
        hotels.Verify(x => x.UpdateAsync(
            It.IsAny<Hotel>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData("", 4, null)]
    [InlineData("Hotel", 0, null)]
    [InlineData("Hotel", 4, "file:///private/primary.png")]
    public async Task UpdateHotelAsync_RejectsInvalidUpdateBeforePersistence(
        string name,
        int starRating,
        string? primaryImageUrl)
    {
        var (service, hotels, images, _) = CreateService();
        var hotel = CreateHotel();
        hotels.Setup(x => x.GetByIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);
        var dto = ValidUpdate();
        dto.Name = name;
        dto.StarRating = starRating;
        dto.PrimaryImageUrl = primaryImageUrl;

        var action = () => service.UpdateHotelAsync(
            hotel.Id,
            dto,
            Guid.NewGuid(),
            isAdmin: true);

        await action.Should().ThrowAsync<ArgumentException>();
        hotels.Verify(x => x.UpdateAsync(
            It.IsAny<Hotel>(),
            It.IsAny<CancellationToken>()), Times.Never);
        images.Verify(x => x.AddAsync(
            It.IsAny<HotelImage>(),
            It.IsAny<CancellationToken>()), Times.Never);
        images.Verify(x => x.UpdateRangeAsync(
            It.IsAny<List<HotelImage>>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task UpdateHotelAsync_ChangesSupportedFieldsAndPreservesOtherHotelState()
    {
        var (service, hotels, images, _) = CreateService();
        var hotel = CreateHotel();
        hotel.IsActive = false;
        var manager = new HotelManager { Id = Guid.NewGuid(), UserId = Guid.NewGuid() };
        hotel.HotelManagers.Add(manager);
        var previousId = hotel.Id;
        hotels.Setup(x => x.GetByIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);
        hotels.Setup(x => x.UpdateAsync(
                hotel,
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);
        var dto = ValidUpdate();
        dto.Description = "Updated description.";

        var result = await service.UpdateHotelAsync(
            hotel.Id,
            dto,
            Guid.NewGuid(),
            isAdmin: true);

        result.Name.Should().Be(dto.Name);
        hotel.Description.Should().Be(dto.Description);
        hotel.Address.Should().Be(dto.Address);
        hotel.City.Should().Be(dto.City);
        hotel.Country.Should().Be(dto.Country);
        hotel.StarRating.Should().Be(dto.StarRating);
        hotel.Id.Should().Be(previousId);
        hotel.IsActive.Should().BeFalse();
        hotel.HotelManagers.Should().ContainSingle().Which.Should().BeSameAs(manager);
        images.Verify(x => x.AddAsync(
            It.IsAny<HotelImage>(),
            It.IsAny<CancellationToken>()), Times.Never);
        images.Verify(x => x.UpdateRangeAsync(
            It.IsAny<List<HotelImage>>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task UpdateHotelAsync_SavesHotelProfileFieldsAndFacilities()
    {
        var (service, hotels, _, _) = CreateService();
        var hotel = CreateHotel();
        hotels.Setup(x => x.GetByIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);
        hotels.Setup(x => x.UpdateAsync(
                hotel,
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);
        var dto = ValidUpdate();
        dto.HotelType = "Boutique Hotel";
        dto.ContactEmail = "hello@example.com";
        dto.ContactPhone = "+994 12 555 0100";
        dto.SeoTitle = "Boutique Hotel in Baku";
        dto.SeoDescription = "Stay in central Baku.";
        dto.CheckInTime = "15:00";
        dto.CheckOutTime = "11:00";
        dto.CancellationPolicy = "Flexible";
        dto.HouseRules = "No smoking indoors.";
        dto.Facilities = ["Wi-Fi", "Pool"];

        var result = await service.UpdateHotelAsync(
            hotel.Id,
            dto,
            Guid.NewGuid(),
            isAdmin: true);

        result.HotelType.Should().Be("Boutique Hotel");
        result.ContactEmail.Should().Be("hello@example.com");
        result.ContactPhone.Should().Be("+994 12 555 0100");
        result.SeoTitle.Should().Be("Boutique Hotel in Baku");
        result.CheckInTime.Should().Be("15:00");
        result.Facilities.Should().BeEquivalentTo(["Wi-Fi", "Pool"]);
        hotel.HouseRules.Should().Be("No smoking indoors.");
    }

    [Fact]
    public async Task UpdateHotelAsync_UpdatesExistingPrimaryImageUrl()
    {
        var (service, hotels, images, _) = CreateService();
        var hotel = CreateHotel();
        var primaryImage = new HotelImage
        {
            Id = Guid.NewGuid(),
            HotelId = hotel.Id,
            ImageUrl = "https://images.example/old.jpg"
        };
        hotel.PrimaryImageId = primaryImage.Id;
        hotel.PrimaryImage = primaryImage;
        hotels.Setup(x => x.GetByIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);
        var dto = ValidUpdate();
        dto.PrimaryImageUrl = "https://images.example/new.jpg";

        var result = await service.UpdateHotelAsync(
            hotel.Id,
            dto,
            Guid.NewGuid(),
            isAdmin: true);

        primaryImage.ImageUrl.Should().Be(dto.PrimaryImageUrl);
        result.PrimaryImageUrl.Should().Be(dto.PrimaryImageUrl);
        images.Verify(x => x.UpdateRangeAsync(
            It.Is<List<HotelImage>>(items =>
                items.Count == 1 && items[0] == primaryImage),
            It.IsAny<CancellationToken>()), Times.Once);
        images.Verify(x => x.AddAsync(
            It.IsAny<HotelImage>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task UpdateHotelAsync_CreatesPrimaryImageWhenHotelHasNone()
    {
        var (service, hotels, images, _) = CreateService();
        var hotel = CreateHotel();
        hotels.Setup(x => x.GetByIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);
        var dto = ValidUpdate();
        dto.PrimaryImageUrl = "https://images.example/new.jpg";
        HotelImage? savedImage = null;
        images.Setup(x => x.AddAsync(
                It.IsAny<HotelImage>(),
                It.IsAny<CancellationToken>()))
            .Callback<HotelImage, CancellationToken>((image, _) => savedImage = image)
            .Returns(Task.CompletedTask);

        var result = await service.UpdateHotelAsync(
            hotel.Id,
            dto,
            Guid.NewGuid(),
            isAdmin: true);

        savedImage.Should().NotBeNull();
        savedImage!.HotelId.Should().Be(hotel.Id);
        savedImage.ImageUrl.Should().Be(dto.PrimaryImageUrl);
        hotel.PrimaryImageId.Should().Be(savedImage.Id);
        result.PrimaryImageId.Should().Be(savedImage.Id);
    }

    [Fact]
    public async Task GetHotelAsync_ReturnsNullWithoutRequestingRatingsWhenMissing()
    {
        var (service, hotels, _, reviews) = CreateService();
        var hotelId = Guid.NewGuid();
        hotels.Setup(x => x.GetByIdAsync(
                hotelId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((Hotel?)null);

        var result = await service.GetHotelAsync(hotelId);

        result.Should().BeNull();
        reviews.Verify(x => x.GetRatingsByHotelIdsAsync(
            It.IsAny<IEnumerable<Guid>>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task GetHotelAsync_MapsHotelAndReviewStatistics()
    {
        var (service, hotels, _, reviews) = CreateService();
        var hotel = CreateHotel();
        hotel.PrimaryImage = new HotelImage
        {
            Id = Guid.NewGuid(),
            HotelId = hotel.Id,
            ImageUrl = "https://images.example/main.jpg"
        };
        hotel.PrimaryImageId = hotel.PrimaryImage.Id;
        hotels.Setup(x => x.GetByIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);
        reviews.Setup(x => x.GetRatingsByHotelIdsAsync(
                It.Is<IEnumerable<Guid>>(ids => ids.Contains(hotel.Id)),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Dictionary<Guid, (double AverageRating, int ReviewCount)>
            {
                [hotel.Id] = (4.5, 8)
            });

        var result = await service.GetHotelAsync(hotel.Id);

        result.Should().NotBeNull();
        result!.Id.Should().Be(hotel.Id);
        result.PrimaryImageId.Should().Be(hotel.PrimaryImageId);
        result.PrimaryImageUrl.Should().Be(hotel.PrimaryImage.ImageUrl);
        result.AverageRating.Should().Be(4.5);
        result.ReviewCount.Should().Be(8);
    }

    [Fact]
    public async Task GetAllHotelsAsync_UsesPaginatedActiveSearchAndReviewStatistics()
    {
        var (service, hotels, _, reviews) = CreateService();
        var first = CreateHotel();
        var second = CreateHotel();
        hotels.Setup(x => x.SearchAsync(
                It.IsAny<SearchHotelsDto>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Hotel> { first, second });
        hotels.Setup(x => x.CountSearchResultsAsync(
                It.IsAny<SearchHotelsDto>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(5);
        reviews.Setup(x => x.GetRatingsByHotelIdsAsync(
                It.IsAny<IEnumerable<Guid>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Dictionary<Guid, (double AverageRating, int ReviewCount)>
            {
                [first.Id] = (4.2, 5),
                [second.Id] = (3.5, 2)
            });

        var result = await service.GetAllHotelsAsync(new SearchHotelsDto
        {
            Page = 2,
            PageSize = 2
        });

        result.Items.Should().HaveCount(2);
        result.Items.Should().ContainSingle(hotel => hotel.Id == first.Id)
            .Which.AverageRating.Should().Be(4.2);
        result.Items.Should().ContainSingle(hotel => hotel.Id == second.Id)
            .Which.ReviewCount.Should().Be(2);
        result.Page.Should().Be(2);
        result.PageSize.Should().Be(2);
        result.TotalCount.Should().Be(5);
        result.TotalPages.Should().Be(3);
        hotels.Verify(x => x.SearchAsync(
            It.Is<SearchHotelsDto>(dto =>
                dto.Page == 2 &&
                dto.PageSize == 2),
            It.IsAny<CancellationToken>()), Times.Once);
        hotels.Verify(x => x.GetAllAsync(
            It.IsAny<CancellationToken>()), Times.Never);
        reviews.Verify(x => x.GetRatingsByHotelIdsAsync(
            It.Is<IEnumerable<Guid>>(ids =>
                ids.ToHashSet().SetEquals(new[] { first.Id, second.Id })),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetMyHotelsAsync_UsesManagerScopedRepositoryForNonAdmin()
    {
        var (service, hotels, _, reviews) = CreateService();
        var managerId = Guid.NewGuid();
        var hotel = CreateHotel();
        hotels.Setup(x => x.GetByManagerIdAsync(
                managerId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Hotel> { hotel });
        reviews.Setup(x => x.GetRatingsByHotelIdsAsync(
                It.IsAny<IEnumerable<Guid>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Dictionary<Guid, (double AverageRating, int ReviewCount)>());

        var result = await service.GetMyHotelsAsync(managerId, isAdmin: false);

        result.Should().ContainSingle().Which.Id.Should().Be(hotel.Id);
        hotels.Verify(x => x.GetByManagerIdAsync(
            managerId,
            It.IsAny<CancellationToken>()), Times.Once);
        hotels.Verify(x => x.GetAllAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task GetMyHotelsAsync_UsesAllHotelsForAdmin()
    {
        var (service, hotels, _, _) = CreateService();
        hotels.Setup(x => x.GetAllAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Hotel>());

        var result = await service.GetMyHotelsAsync(Guid.NewGuid(), isAdmin: true);

        result.Should().BeEmpty();
        hotels.Verify(x => x.GetAllAsync(It.IsAny<CancellationToken>()), Times.Once);
        hotels.Verify(x => x.GetByManagerIdAsync(
            It.IsAny<Guid>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task SetHotelStatusAsync_DeactivatesHotelForAdmin()
    {
        var hotel = CreateHotel();
        var hotelRepository = new Mock<IHotelRepository>();
        hotelRepository.Setup(x => x.GetByIdAsync(
                hotel.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(hotel);
        var service = new HotelService(
            hotelRepository.Object,
            new Mock<IHotelImageRepository>().Object,
            new Mock<IHotelReviewRepository>().Object);

        await service.SetHotelStatusAsync(
            hotel.Id,
            isActive: false,
            Guid.NewGuid(),
            isAdmin: true);

        hotel.IsActive.Should().BeFalse();
        hotelRepository.Verify(x => x.UpdateAsync(
            hotel,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task SearchHotelsAsync_ValidatesPaginationBeforeRepositoryQuery()
    {
        var hotelRepository = new Mock<IHotelRepository>();
        var service = new HotelService(
            hotelRepository.Object,
            new Mock<IHotelImageRepository>().Object,
            new Mock<IHotelReviewRepository>().Object);

        var action = () => service.SearchHotelsAsync(new SearchHotelsDto
        {
            Page = 0,
            PageSize = 12
        });

        await action.Should().ThrowAsync<ArgumentException>();
        hotelRepository.Verify(x => x.SearchAsync(
            It.IsAny<SearchHotelsDto>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task SearchHotelsAsync_PassesFiltersAndReturnsPageAndRatingData()
    {
        var (service, hotels, _, reviews) = CreateService();
        var hotel = CreateHotel();
        hotel.City = "Paris";
        hotel.Country = "France";
        hotels.Setup(x => x.SearchAsync(
                It.IsAny<SearchHotelsDto>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Hotel> { hotel });
        hotels.Setup(x => x.CountSearchResultsAsync(
                It.IsAny<SearchHotelsDto>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(5);
        reviews.Setup(x => x.GetRatingsByHotelIdsAsync(
                It.IsAny<IEnumerable<Guid>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Dictionary<Guid, (double AverageRating, int ReviewCount)>
            {
                [hotel.Id] = (4.75, 4)
            });
        var checkIn = DateTime.SpecifyKind(
            DateTime.UtcNow.Date.AddDays(10),
            DateTimeKind.Unspecified);
        var dto = new SearchHotelsDto
        {
            City = "Paris",
            Country = "France",
            StarRating = 4,
            MinimumAverageRating = 4.5,
            CheckIn = checkIn,
            CheckOut = checkIn.AddDays(2),
            NumberOfGuests = 2,
            SortBy = "AverageRating",
            Page = 2,
            PageSize = 2
        };

        var result = await service.SearchHotelsAsync(dto);

        result.Items.Should().ContainSingle().Which.AverageRating.Should().Be(4.75);
        result.Items[0].ReviewCount.Should().Be(4);
        result.Page.Should().Be(2);
        result.PageSize.Should().Be(2);
        result.TotalCount.Should().Be(5);
        result.TotalPages.Should().Be(3);
        dto.CheckIn!.Value.Kind.Should().Be(DateTimeKind.Utc);
        dto.CheckOut!.Value.Kind.Should().Be(DateTimeKind.Utc);
        hotels.Verify(x => x.SearchAsync(
            It.Is<SearchHotelsDto>(query =>
                query.City == "Paris" &&
                query.Country == "France" &&
                query.StarRating == 4 &&
                query.MinimumAverageRating == 4.5 &&
                query.NumberOfGuests == 2 &&
                query.Page == 2 &&
                query.PageSize == 2 &&
                query.SortBy == "AverageRating" &&
                query.CheckIn!.Value.Kind == DateTimeKind.Utc),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task SearchHotelsAsync_ReturnsEmptyPageWhenNoMatchesExist()
    {
        var (service, hotels, _, reviews) = CreateService();
        hotels.Setup(x => x.SearchAsync(
                It.IsAny<SearchHotelsDto>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Hotel>());
        hotels.Setup(x => x.CountSearchResultsAsync(
                It.IsAny<SearchHotelsDto>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(0);
        reviews.Setup(x => x.GetRatingsByHotelIdsAsync(
                It.IsAny<IEnumerable<Guid>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Dictionary<Guid, (double AverageRating, int ReviewCount)>());

        var result = await service.SearchHotelsAsync(new SearchHotelsDto
        {
            City = "Nowhere",
            Page = 1,
            PageSize = 12
        });

        result.Items.Should().BeEmpty();
        result.TotalCount.Should().Be(0);
        result.TotalPages.Should().Be(0);
    }

    public static TheoryData<SearchHotelsDto> InvalidSearchParameters => new()
    {
        new SearchHotelsDto { StarRating = 6 },
        new SearchHotelsDto { MinimumAverageRating = 0 },
        new SearchHotelsDto { MinimumAverageRating = 6 },
        new SearchHotelsDto { SortBy = "Price" },
        new SearchHotelsDto { CheckIn = DateTime.UtcNow.AddDays(1) },
        new SearchHotelsDto
        {
            CheckIn = DateTime.UtcNow.Date.AddDays(1),
            CheckOut = DateTime.UtcNow.Date.AddDays(1)
        },
        new SearchHotelsDto
        {
            CheckIn = DateTime.UtcNow.Date.AddDays(-1),
            CheckOut = DateTime.UtcNow.Date.AddDays(1)
        },
        new SearchHotelsDto { NumberOfGuests = 0 },
        new SearchHotelsDto { PageSize = 0 },
        new SearchHotelsDto { PageSize = 101 }
    };

    [Theory]
    [MemberData(nameof(InvalidSearchParameters))]
    public async Task SearchHotelsAsync_RejectsInvalidFilters(
        SearchHotelsDto invalidSearch)
    {
        var (service, hotels, _, reviews) = CreateService();

        var action = () => service.SearchHotelsAsync(invalidSearch);

        await action.Should().ThrowAsync<ArgumentException>();
        hotels.Verify(x => x.SearchAsync(
            It.IsAny<SearchHotelsDto>(),
            It.IsAny<CancellationToken>()), Times.Never);
        hotels.Verify(x => x.CountSearchResultsAsync(
            It.IsAny<SearchHotelsDto>(),
            It.IsAny<CancellationToken>()), Times.Never);
        reviews.Verify(x => x.GetRatingsByHotelIdsAsync(
            It.IsAny<IEnumerable<Guid>>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    private static (
        HotelService Service,
        Mock<IHotelRepository> HotelRepository,
        Mock<IHotelImageRepository> ImageRepository,
        Mock<IHotelReviewRepository> ReviewRepository) CreateService()
    {
        var hotels = new Mock<IHotelRepository>();
        var images = new Mock<IHotelImageRepository>();
        var reviews = new Mock<IHotelReviewRepository>();
        return (
            new HotelService(hotels.Object, images.Object, reviews.Object),
            hotels,
            images,
            reviews);
    }

    private static CreateHotelDto ValidCreate() => new()
    {
        Name = "Seaside",
        Description = "A small seaside hotel.",
        Address = "1 Shore Road",
        City = "Bay City",
        Country = "Example",
        StarRating = 4
    };

    private static Hotel CreateHotel() => new()
    {
        Id = Guid.NewGuid(),
        Name = "Original Hotel",
        Address = "1 Road",
        City = "City",
        Country = "Country",
        StarRating = 3
    };

    private static UpdateHotelDto ValidUpdate() => new()
    {
        Name = "Updated Hotel",
        Address = "2 Road",
        City = "New City",
        Country = "Country",
        StarRating = 4
    };
}
