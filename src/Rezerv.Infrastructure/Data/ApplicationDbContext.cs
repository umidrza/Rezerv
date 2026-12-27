using Microsoft.EntityFrameworkCore;
using Rezerv.Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Rezerv.Infrastructure.Identity;

namespace Rezerv.Infrastructure.Data;

public class ApplicationDbContext : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<Hotel> Hotels { get; set; }
    public DbSet<RoomType> RoomTypes { get; set; }
    public DbSet<RoomTypeBed> RoomTypeBeds { get; set; }
    public DbSet<RoomTypeAmenity> RoomTypeAmenities { get; set; }
    public DbSet<RoomTypeImage> RoomTypeImages { get; set; }
    public DbSet<RoomTypeAvailabilityOverride> RoomTypeAvailabilityOverrides { get; set; }
    public DbSet<Room> Rooms { get; set; }
    public DbSet<Booking> Bookings { get; set; }
    public DbSet<HotelManager> HotelManagers { get; set; }
    public DbSet<HotelRegistration> HotelRegistrations { get; set; }
    public DbSet<HotelImage> HotelImages { get; set; }
    public DbSet<HotelFacility> HotelFacilities { get; set; }
    public DbSet<HotelReview> HotelReviews { get; set; }
    public DbSet<HotelFavorite> HotelFavorites { get; set; }
    public DbSet<RoomImage> RoomImages { get; set; }
    public DbSet<PaymentWebhookEvent> PaymentWebhookEvents { get; set; }
    public DbSet<PaymentAttempt> PaymentAttempts { get; set; }
    public DbSet<UserNotification> UserNotifications { get; set; }
    public DbSet<UserNotificationPreferences> UserNotificationPreferences { get; set; }
    public DbSet<UserSession> UserSessions { get; set; }
    public DbSet<LoginChallenge> LoginChallenges { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Hotel → RoomTypes
        modelBuilder.Entity<RoomType>()
            .HasOne(rt => rt.Hotel)
            .WithMany(h => h.RoomTypes)
            .HasForeignKey(rt => rt.HotelId);

        // RoomType → Rooms
        modelBuilder.Entity<Room>()
            .HasOne(r => r.RoomType)
            .WithMany(rt => rt.Rooms)
            .HasForeignKey(r => r.RoomTypeId);

        // Hotel → Bookings
        modelBuilder.Entity<Booking>()
            .HasOne(b => b.Hotel)
            .WithMany()
            .HasForeignKey(b => b.HotelId);

        // Decimal precision
        modelBuilder.Entity<RoomType>()
            .Property(rt => rt.PricePerNight)
            .HasPrecision(10, 2);

        modelBuilder.Entity<Hotel>(entity =>
        {
            entity.Property(hotel => hotel.HotelType)
                .HasMaxLength(80)
                .HasDefaultValue("Hotel");
            entity.Property(hotel => hotel.ContactEmail)
                .HasMaxLength(254)
                .HasDefaultValue(string.Empty);
            entity.Property(hotel => hotel.ContactPhone)
                .HasMaxLength(40)
                .HasDefaultValue(string.Empty);
            entity.Property(hotel => hotel.SeoTitle)
                .HasMaxLength(200)
                .HasDefaultValue(string.Empty);
            entity.Property(hotel => hotel.SeoDescription)
                .HasMaxLength(500)
                .HasDefaultValue(string.Empty);
            entity.Property(hotel => hotel.CheckInTime)
                .HasMaxLength(5)
                .HasDefaultValue(string.Empty);
            entity.Property(hotel => hotel.CheckOutTime)
                .HasMaxLength(5)
                .HasDefaultValue(string.Empty);
            entity.Property(hotel => hotel.CancellationPolicy)
                .HasMaxLength(40)
                .HasDefaultValue(string.Empty);
            entity.Property(hotel => hotel.HouseRules)
                .HasMaxLength(2000)
                .HasDefaultValue(string.Empty);
            entity.Property(hotel => hotel.UpdatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.HasIndex(hotel => hotel.IsActive);
            entity.HasIndex(hotel => new { hotel.IsActive, hotel.Name });
            entity.HasIndex(hotel => new { hotel.IsActive, hotel.City });
            entity.HasIndex(hotel => new { hotel.IsActive, hotel.Country });
            entity.HasIndex(hotel => new { hotel.IsActive, hotel.StarRating });
        });

        modelBuilder.Entity<HotelFacility>(entity =>
        {
            entity.HasKey(facility => facility.Id);
            entity.Property(facility => facility.Name)
                .IsRequired()
                .HasMaxLength(100);
            entity.HasOne(facility => facility.Hotel)
                .WithMany(hotel => hotel.Facilities)
                .HasForeignKey(facility => facility.HotelId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasIndex(facility => new { facility.HotelId, facility.Name })
                .IsUnique();
        });

        modelBuilder.Entity<RoomType>(entity =>
        {
            entity.Property(roomType => roomType.RoomSizeSquareMeters)
                .HasPrecision(8, 2)
                .HasDefaultValue(0m);
            entity.Property(roomType => roomType.MaximumAdults)
                .HasDefaultValue(0);
            entity.Property(roomType => roomType.MaximumChildren)
                .HasDefaultValue(0);
            entity.HasIndex(roomType => roomType.HotelId);
        });

        modelBuilder.Entity<RoomTypeBed>(entity =>
        {
            entity.HasKey(bed => bed.Id);
            entity.Property(bed => bed.BedType)
                .IsRequired()
                .HasMaxLength(40);
            entity.HasOne(bed => bed.RoomType)
                .WithMany(roomType => roomType.Beds)
                .HasForeignKey(bed => bed.RoomTypeId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasIndex(bed => new { bed.RoomTypeId, bed.BedType })
                .IsUnique();
        });

        modelBuilder.Entity<RoomTypeAmenity>(entity =>
        {
            entity.HasKey(amenity => amenity.Id);
            entity.Property(amenity => amenity.Name)
                .IsRequired()
                .HasMaxLength(100);
            entity.HasOne(amenity => amenity.RoomType)
                .WithMany(roomType => roomType.Amenities)
                .HasForeignKey(amenity => amenity.RoomTypeId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasIndex(amenity => new { amenity.RoomTypeId, amenity.Name })
                .IsUnique();
        });

        modelBuilder.Entity<RoomTypeImage>(entity =>
        {
            entity.HasKey(image => image.Id);
            entity.Property(image => image.ImageUrl)
                .IsRequired()
                .HasMaxLength(2048);
            entity.Property(image => image.AltText)
                .HasMaxLength(500);
            entity.HasOne(image => image.RoomType)
                .WithMany(roomType => roomType.Images)
                .HasForeignKey(image => image.RoomTypeId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasIndex(image => new { image.RoomTypeId, image.DisplayOrder })
                .IsUnique();
            entity.HasIndex(image => image.RoomTypeId)
                .IsUnique()
                .HasFilter("\"IsPrimary\" = TRUE");
        });

        modelBuilder.Entity<RoomTypeAvailabilityOverride>(entity =>
        {
            entity.HasKey(availability => new
            {
                availability.RoomTypeId,
                availability.Date
            });
            entity.Property(availability => availability.Date)
                .HasColumnType("date");
            entity.HasOne(availability => availability.RoomType)
                .WithMany(roomType => roomType.AvailabilityOverrides)
                .HasForeignKey(availability => availability.RoomTypeId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Room>(entity =>
        {
            entity.HasIndex(room => new { room.RoomTypeId, room.IsActive });
            entity.HasOne(room => room.PrimaryImage)
                .WithMany()
                .HasForeignKey(room => room.PrimaryImageId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<RoomImage>(entity =>
        {
            entity.HasKey(image => image.Id);
            entity.Property(image => image.ImageUrl).IsRequired().HasMaxLength(2048);
            entity.Property(image => image.AltText).HasMaxLength(500);
            entity.HasOne(image => image.Room)
                .WithMany(room => room.Images)
                .HasForeignKey(image => image.RoomId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasIndex(image => new { image.RoomId, image.DisplayOrder }).IsUnique();
            entity.HasIndex(image => image.RoomId).IsUnique().HasFilter("\"IsPrimary\" = TRUE");
        });

        // Room → Bookings
        modelBuilder.Entity<Booking>()
            .HasOne(b => b.Room)
            .WithMany(r => r.Bookings)
            .HasForeignKey(b => b.RoomId)
            .IsRequired()
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Booking>()
            .Property(b => b.TotalPrice)
            .HasPrecision(10, 2);

        modelBuilder.Entity<Booking>()
            .Property(b => b.PricePerNight)
            .HasPrecision(10, 2);

        modelBuilder.Entity<HotelManager>(entity =>
        {
            entity.HasKey(hm => hm.Id);

            entity.HasOne(hm => hm.Hotel)
                .WithMany(h => h.HotelManagers)
                .HasForeignKey(hm => hm.HotelId);

            entity.HasIndex(hm => new { hm.UserId, hm.HotelId })
                .IsUnique();
        });

        modelBuilder.Entity<HotelRegistration>(entity =>
        {
            entity.HasKey(registration => registration.Id);
            entity.Property(registration => registration.Status)
                .HasConversion<int>();
            entity.Property(registration => registration.DraftDataJson)
                .IsRequired();
            entity.Property(registration => registration.AdminNotes)
                .HasMaxLength(2000);
            entity.HasOne<ApplicationUser>()
                .WithMany()
                .HasForeignKey(registration => registration.ManagerId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne<Hotel>()
                .WithMany()
                .HasForeignKey(registration => registration.HotelId)
                .OnDelete(DeleteBehavior.SetNull);
            entity.HasIndex(registration => registration.ManagerId);
            entity.HasIndex(registration => new
            {
                registration.Status,
                registration.CreatedAt
            });
        });

        modelBuilder.Entity<HotelImage>(entity =>
        {
            entity.HasKey(i => i.Id);

            entity.HasOne(i => i.Hotel)
                .WithMany(h => h.Images)
                .HasForeignKey(i => i.HotelId);
        });

        modelBuilder.Entity<Hotel>()
            .HasOne(h => h.PrimaryImage)
            .WithMany()
            .HasForeignKey(h => h.PrimaryImageId)
            .OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<HotelReview>(entity =>
        {
            entity.HasKey(r => r.Id);

            entity.Property(r => r.Rating)
                .IsRequired();

            entity.Property(r => r.Comment)
                .HasMaxLength(1000)
                .IsRequired();

            entity.HasOne(r => r.Hotel)
                .WithMany(h => h.Reviews)
                .HasForeignKey(r => r.HotelId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(r => new { r.HotelId, r.UserId })
                .IsUnique();
        });

        modelBuilder.Entity<HotelFavorite>(entity =>
        {
            entity.HasKey(f => f.Id);

            entity.HasOne(f => f.Hotel)
                .WithMany(h => h.Favorites)
                .HasForeignKey(f => f.HotelId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(f => new { f.UserId, f.HotelId })
                .IsUnique();
        });

        modelBuilder.Entity<Booking>(entity =>
        {
            entity.Property(booking => booking.RefundedAmount)
                .HasPrecision(10, 2);
            entity.Property(booking => booking.PaymentIntentId)
                .HasMaxLength(255);
            entity.HasIndex(booking => new
            {
                booking.RoomId,
                booking.Status,
                booking.CheckIn,
                booking.CheckOut
            });
            entity.HasIndex(booking => booking.HotelId);
            entity.HasIndex(booking => booking.UserId);
        });

        modelBuilder.Entity<PaymentWebhookEvent>(entity =>
        {
            entity.HasKey(webhook => webhook.Id);
            entity.HasIndex(webhook => new { webhook.Provider, webhook.EventId })
                .IsUnique();
        });

        modelBuilder.Entity<PaymentAttempt>(entity =>
        {
            entity.HasKey(attempt => attempt.Id);
            entity.Property(attempt => attempt.IdempotencyKey)
                .HasMaxLength(255)
                .IsRequired();
            entity.Property(attempt => attempt.CheckoutSessionId).HasMaxLength(255);
            entity.Property(attempt => attempt.PaymentIntentId).HasMaxLength(255);
            entity.Property(attempt => attempt.CheckoutUrl).HasMaxLength(2048);
            entity.Property(attempt => attempt.Version).IsConcurrencyToken();
            entity.HasOne(attempt => attempt.Booking)
                .WithMany()
                .HasForeignKey(attempt => attempt.BookingId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasIndex(attempt => new { attempt.BookingId, attempt.IdempotencyKey })
                .IsUnique();
            entity.HasIndex(attempt => attempt.BookingId)
                .IsUnique()
                .HasFilter("\"Status\" IN (0, 1)");
        });

        modelBuilder.Entity<UserNotification>(entity =>
        {
            entity.HasKey(notification => notification.Id);
            entity.Property(notification => notification.Title)
                .HasMaxLength(200)
                .IsRequired();
            entity.Property(notification => notification.Message)
                .HasMaxLength(1000)
                .IsRequired();
            entity.Property(notification => notification.BadgeText)
                .HasMaxLength(64);
            entity.Property(notification => notification.TargetUrl)
                .HasMaxLength(2048);
            entity.Property(notification => notification.DeduplicationKey)
                .HasMaxLength(255);
            entity.Property(notification => notification.PricePerNight)
                .HasPrecision(10, 2);
            entity.HasOne<ApplicationUser>()
                .WithMany()
                .HasForeignKey(notification => notification.UserId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasIndex(notification => new
                {
                    notification.UserId,
                    notification.CreatedAt
                })
                .IsDescending(false, true);
            entity.HasIndex(notification => new
                {
                    notification.UserId,
                    notification.DeduplicationKey
                })
                .IsUnique()
                .HasFilter("\"DeduplicationKey\" IS NOT NULL");
        });

        modelBuilder.Entity<UserNotificationPreferences>(entity =>
        {
            entity.HasKey(preferences => preferences.UserId);
            entity.HasOne<ApplicationUser>()
                .WithOne()
                .HasForeignKey<UserNotificationPreferences>(
                    preferences => preferences.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<UserSession>(entity =>
        {
            entity.HasKey(session => session.Id);
            entity.Property(session => session.UserAgent).HasMaxLength(512);
            entity.HasOne<ApplicationUser>()
                .WithMany()
                .HasForeignKey(session => session.UserId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasIndex(session => new { session.UserId, session.RevokedAt });
        });

        modelBuilder.Entity<LoginChallenge>(entity =>
        {
            entity.HasKey(challenge => challenge.Id);
            entity.Property(challenge => challenge.Channel).HasMaxLength(16);
            entity.Property(challenge => challenge.Version).IsConcurrencyToken();
            entity.HasOne<ApplicationUser>()
                .WithMany()
                .HasForeignKey(challenge => challenge.UserId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasIndex(challenge => new { challenge.UserId, challenge.ExpiresAt });
        });
    }
}
