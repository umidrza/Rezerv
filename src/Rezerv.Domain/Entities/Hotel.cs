namespace Rezerv.Domain.Entities;

public class Hotel
{
    public Guid Id { get; set; }

    public required string Name { get; set; }

    public string Description { get; set; } = string.Empty;

    public required string Address { get; set; }

    public required string City { get; set; }

    public required string Country { get; set; }

    public int StarRating { get; set; }

    public string HotelType { get; set; } = "Hotel";

    public string ContactEmail { get; set; } = string.Empty;

    public string ContactPhone { get; set; } = string.Empty;

    public string SeoTitle { get; set; } = string.Empty;

    public string SeoDescription { get; set; } = string.Empty;

    public string CheckInTime { get; set; } = string.Empty;

    public string CheckOutTime { get; set; } = string.Empty;

    public string CancellationPolicy { get; set; } = string.Empty;

    public string HouseRules { get; set; } = string.Empty;

    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;

    public bool IsActive { get; set; } = true;

    public Guid? PrimaryImageId { get; set; }
    public HotelImage? PrimaryImage { get; set; }

    public ICollection<RoomType> RoomTypes { get; set; } = new List<RoomType>();
    public ICollection<HotelManager> HotelManagers { get; set; } = new List<HotelManager>();
    public ICollection<HotelImage> Images { get; set; } = new List<HotelImage>();
    public ICollection<HotelFacility> Facilities { get; set; } = new List<HotelFacility>();
    public ICollection<HotelReview> Reviews { get; set; } = new List<HotelReview>();
    public ICollection<HotelFavorite> Favorites { get; set; } = new List<HotelFavorite>();

}