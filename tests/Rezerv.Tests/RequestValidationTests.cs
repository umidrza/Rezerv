using System.ComponentModel.DataAnnotations;
using Rezerv.Application.DTOs.Booking;
using Rezerv.Application.DTOs.Hotel;
using Rezerv.Application.DTOs.HotelReview;
using Rezerv.Application.DTOs.Room;
using Rezerv.Application.DTOs.RoomType;

namespace Rezerv.Tests;

public sealed class RequestValidationTests
{
    [Fact]
    public void CreateBookingDto_RejectsCheckoutAtOrBeforeCheckin()
    {
        var checkIn = DateTime.UtcNow.Date.AddDays(1);
        var dto = new CreateBookingDto
        {
            HotelId = Guid.NewGuid(),
            RoomId = Guid.NewGuid(),
            CheckIn = checkIn,
            CheckOut = checkIn,
            NumberOfGuests = 1
        };

        var errors = Validate(dto);

        Assert.Contains(
            errors,
            error => error.MemberNames.Contains(nameof(CreateBookingDto.CheckOut)));
    }

    [Fact]
    public void CreateHotelReviewDto_RejectsRatingOutsideOneToFive()
    {
        var dto = new CreateHotelReviewDto
        {
            Rating = 6,
            Comment = "Helpful review"
        };

        var errors = Validate(dto);

        Assert.Contains(
            errors,
            error => error.MemberNames.Contains(nameof(CreateHotelReviewDto.Rating)));
    }

    [Fact]
    public void CreateHotelReviewDto_RejectsEmptyOrOversizedComment()
    {
        var emptyCommentErrors = Validate(new CreateHotelReviewDto
        {
            Rating = 4,
            Comment = ""
        });
        var oversizedCommentErrors = Validate(new CreateHotelReviewDto
        {
            Rating = 4,
            Comment = new string('a', 1001)
        });

        Assert.Contains(emptyCommentErrors, error =>
            error.MemberNames.Contains(nameof(CreateHotelReviewDto.Comment)));
        Assert.Contains(oversizedCommentErrors, error =>
            error.MemberNames.Contains(nameof(CreateHotelReviewDto.Comment)));
    }

    [Fact]
    public void SearchHotelsDto_RejectsInvalidPaginationBounds()
    {
        var dto = new SearchHotelsDto
        {
            Page = 0,
            PageSize = 101
        };

        var errors = Validate(dto);

        Assert.Contains(
            errors,
            error => error.MemberNames.Contains(nameof(SearchHotelsDto.Page)));
        Assert.Contains(
            errors,
            error => error.MemberNames.Contains(nameof(SearchHotelsDto.PageSize)));
    }

    [Fact]
    public void CreateHotelDto_RequiresNameAddressCityCountryAndValidStarRating()
    {
        var errors = Validate(new CreateHotelDto());

        Assert.Contains(errors, error =>
            error.MemberNames.Contains(nameof(CreateHotelDto.Name)));
        Assert.Contains(errors, error =>
            error.MemberNames.Contains(nameof(CreateHotelDto.Address)));
        Assert.Contains(errors, error =>
            error.MemberNames.Contains(nameof(CreateHotelDto.City)));
        Assert.Contains(errors, error =>
            error.MemberNames.Contains(nameof(CreateHotelDto.Country)));
        Assert.Contains(errors, error =>
            error.MemberNames.Contains(nameof(CreateHotelDto.StarRating)));
    }

    [Fact]
    public void CreateRoomTypeDto_RejectsMissingHotelNameAndOutOfRangeCapacityOrPrice()
    {
        var dto = new CreateRoomTypeDto
        {
            Name = "",
            Capacity = 101,
            PricePerNight = 0
        };

        var errors = Validate(dto);

        Assert.Contains(errors, error =>
            error.MemberNames.Contains(nameof(CreateRoomTypeDto.HotelId)));
        Assert.Contains(errors, error =>
            error.MemberNames.Contains(nameof(CreateRoomTypeDto.Name)));
        Assert.Contains(errors, error =>
            error.MemberNames.Contains(nameof(CreateRoomTypeDto.Capacity)));
        Assert.Contains(errors, error =>
            error.MemberNames.Contains(nameof(CreateRoomTypeDto.PricePerNight)));
    }

    [Fact]
    public void CreateRoomDto_RejectsMissingRoomTypeLongRoomNumberAndNegativeFloor()
    {
        var dto = new CreateRoomDto
        {
            RoomNumber = new string('1', 51),
            Floor = -1
        };

        var errors = Validate(dto);

        Assert.Contains(errors, error =>
            error.MemberNames.Contains(nameof(CreateRoomDto.RoomTypeId)));
        Assert.Contains(errors, error =>
            error.MemberNames.Contains(nameof(CreateRoomDto.RoomNumber)));
        Assert.Contains(errors, error =>
            error.MemberNames.Contains(nameof(CreateRoomDto.Floor)));
    }

    [Fact]
    public void UpdateRoomDto_RejectsRoomNumberLongerThanSupportedLength()
    {
        var dto = new UpdateRoomDto
        {
            RoomNumber = new string('1', 51),
            Floor = 0
        };

        var errors = Validate(dto);

        Assert.Contains(errors, error =>
            error.MemberNames.Contains(nameof(UpdateRoomDto.RoomNumber)));
    }

    private static List<ValidationResult> Validate(object instance)
    {
        var errors = new List<ValidationResult>();
        Validator.TryValidateObject(
            instance,
            new ValidationContext(instance),
            errors,
            validateAllProperties: true);
        return errors;
    }
}
