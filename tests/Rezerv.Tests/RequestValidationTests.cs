using System.ComponentModel.DataAnnotations;
using Rezerv.Application.DTOs.Booking;
using Rezerv.Application.DTOs.Hotel;
using Rezerv.Application.DTOs.HotelReview;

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
