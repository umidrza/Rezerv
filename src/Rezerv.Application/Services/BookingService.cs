using Microsoft.Extensions.Logging;
using Rezerv.Application.DTOs.Booking;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Security;
using Rezerv.Application.Validation;
using Rezerv.Domain.Entities;
using Rezerv.Domain.Enums;

namespace Rezerv.Application.Services;

/// <summary>
/// New bookings start as Submitted. Submitted bookings may become Approved,
/// Rejected, or Cancelled. Approved bookings cannot be cancelled and become
/// Completed after checkout. Rejected, Cancelled, and Completed are terminal
/// states. Availability-blocking statuses and date overlap rules are defined
/// by BookingAvailabilitySpecification.
/// </summary>
public class BookingService : IBookingService
{
    private static readonly TimeSpan UnpaidBookingLifetime =
        TimeSpan.FromMinutes(30);

    private readonly IBookingRepository _bookingRepository;
    private readonly IRoomRepository _roomRepository;
    private readonly IHotelManagerRepository _hotelManagerRepository;
    private readonly IBookingNotificationService? _bookingNotificationService;
    private readonly IPaymentService? _paymentService;
    private readonly IInAppNotificationService? _inAppNotificationService;
    private readonly ILogger<BookingService>? _logger;

    public BookingService(
        IBookingRepository bookingRepository,
        IRoomRepository roomRepository,
        IHotelManagerRepository hotelManagerRepository,
        IBookingNotificationService? bookingNotificationService = null,
        IPaymentService? paymentService = null,
        IInAppNotificationService? inAppNotificationService = null,
        ILogger<BookingService>? logger = null)
    {
        _bookingRepository = bookingRepository;
        _roomRepository = roomRepository;
        _hotelManagerRepository = hotelManagerRepository;
        _bookingNotificationService = bookingNotificationService;
        _paymentService = paymentService;
        _inAppNotificationService = inAppNotificationService;
        _logger = logger;
    }

    public async Task<BookingDto> CreateBookingAsync(
        CreateBookingDto dto,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        BookingDateValidation.ValidateCheckInNotInPast(dto.CheckIn);
        BookingDateValidation.ValidateCheckOutAfterCheckIn(
            dto.CheckIn,
            dto.CheckOut);

        if (dto.NumberOfGuests <= 0)
            throw new ArgumentException("Number of guests must be greater than zero.");

        var room = await _roomRepository.GetByIdAsync(
            dto.RoomId,
            cancellationToken);

        if (room == null || !room.IsActive)
            throw new ArgumentException("Room not found or inactive.");

        if (room.RoomType.HotelId != dto.HotelId)
            throw new ArgumentException("Room does not belong to this hotel.");

        if (dto.NumberOfGuests > room.RoomType.Capacity)
            throw new ArgumentException("Room capacity exceeded.");

        var checkIn = DateTime.SpecifyKind(dto.CheckIn, DateTimeKind.Utc);
        var checkOut = DateTime.SpecifyKind(dto.CheckOut, DateTimeKind.Utc);

        var pricePerNight = room.RoomType.PricePerNight;
        var nights = (checkOut.Date - checkIn.Date).Days;
        var totalPrice = pricePerNight * nights;

        var booking = new Booking
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            HotelId = dto.HotelId,
            RoomId = dto.RoomId,
            CheckIn = checkIn,
            CheckOut = checkOut,
            NumberOfGuests = dto.NumberOfGuests,
            PricePerNight = pricePerNight,
            TotalPrice = totalPrice,
            Status = BookingStatus.Submitted,
            CreatedAt = DateTime.UtcNow
        };

        await _bookingRepository.AddIfAvailableAsync(booking, cancellationToken);

        var createdBooking = await GetBookingAsync(booking.Id, cancellationToken)
            ?? throw new InvalidOperationException("Booking could not be retrieved.");

        if (_inAppNotificationService is not null)
        {
            await TryNotifyInAppAsync(
                booking.Id,
                () => _inAppNotificationService.NotifyBookingSubmittedAsync(
                    userId,
                    booking.Id,
                    createdBooking.HotelName,
                    createdBooking.CheckIn,
                    cancellationToken),
                cancellationToken);
        }

        return createdBooking;
    }

    public async Task<BookingDto?> GetBookingAsync(
        Guid bookingId,
        CancellationToken cancellationToken = default)
    {
        var booking = await _bookingRepository.GetByIdAsync(
            bookingId,
            cancellationToken);

        return booking == null ? null : MapToDto(booking);
    }

    public async Task<bool> CheckRoomAvailabilityAsync(
        Guid roomId,
        DateTime checkIn,
        DateTime checkOut,
        CancellationToken cancellationToken = default)
    {
        BookingDateValidation.ValidateCheckInNotInPast(checkIn);
        BookingDateValidation.ValidateCheckOutAfterCheckIn(checkIn, checkOut);

        var room = await _roomRepository.GetByIdAsync(
            roomId,
            cancellationToken);

        if (room == null || !room.IsActive)
            return false;

        checkIn = DateTime.SpecifyKind(checkIn, DateTimeKind.Utc);
        checkOut = DateTime.SpecifyKind(checkOut, DateTimeKind.Utc);

        return await _roomRepository.IsRoomAvailableAsync(
            roomId,
            checkIn,
            checkOut,
            cancellationToken);
    }

    public async Task<bool> ApproveBookingAsync(
        Guid bookingId,
        Guid userId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        var booking = await _bookingRepository.GetByIdAsync(
            bookingId,
            cancellationToken);

        if (booking == null)
            return false;

        await HotelManagerAuthorization.EnsureCanManageHotelAsync(
            _hotelManagerRepository,
            userId,
            booking.HotelId,
            isAdmin,
            cancellationToken);

        if (booking.Status != BookingStatus.Submitted)
            return false;

        if (booking.PaymentStatus != PaymentStatus.Paid)
            return false;

        BookingStateTransitions.EnsureTransition(
            booking.Status,
            BookingStatus.Approved);
        if (!PaymentStateTransitions.IsValidCombination(
            BookingStatus.Approved,
            booking.PaymentStatus))
        {
            throw new InvalidOperationException(
                "Booking and payment statuses are inconsistent.");
        }

        var approved = await _bookingRepository.ApproveAsync(
            bookingId,
            cancellationToken);

        if (approved && _bookingNotificationService is not null)
        {
            await _bookingNotificationService.SendStatusChangedAsync(
                booking.UserId,
                booking.Id,
                booking.Hotel.Name,
                BookingStatus.Approved,
                cancellationToken);
        }

        if (approved && _inAppNotificationService is not null)
        {
            await TryNotifyInAppAsync(
                bookingId,
                () => _inAppNotificationService.NotifyBookingStatusChangedAsync(
                    booking.UserId,
                    booking.Id,
                    booking.Hotel.Name,
                    BookingStatus.Approved,
                    cancellationToken),
                cancellationToken);
        }

        return approved;
    }

    public async Task<bool> RejectBookingAsync(
        Guid bookingId,
        Guid userId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        var booking = await _bookingRepository.GetByIdAsync(
            bookingId,
            cancellationToken);

        if (booking == null)
            return false;

        await HotelManagerAuthorization.EnsureCanManageHotelAsync(
            _hotelManagerRepository,
            userId,
            booking.HotelId,
            isAdmin,
            cancellationToken);

        if (booking.Status != BookingStatus.Submitted)
            return false;

        BookingStateTransitions.EnsureTransition(
            booking.Status,
            BookingStatus.Rejected);

        if (booking.PaymentStatus == PaymentStatus.Paid &&
            _paymentService is not null)
        {
            await _paymentService.RefundAsync(
                booking.Id,
                booking.UserId,
                cancellationToken);
        }

        booking.Status = BookingStatus.Rejected;

        await _bookingRepository.UpdateAsync(booking, cancellationToken);

        if (_bookingNotificationService is not null)
        {
            await _bookingNotificationService.SendStatusChangedAsync(
                booking.UserId,
                booking.Id,
                booking.Hotel.Name,
                BookingStatus.Rejected,
                cancellationToken);
        }

        if (_inAppNotificationService is not null)
        {
            await TryNotifyInAppAsync(
                bookingId,
                () => _inAppNotificationService.NotifyBookingStatusChangedAsync(
                    booking.UserId,
                    booking.Id,
                    booking.Hotel.Name,
                    BookingStatus.Rejected,
                    cancellationToken),
                cancellationToken);
        }

        return true;
    }

    public async Task<List<BookingDto>> GetHotelBookingsAsync(
        Guid hotelId,
        Guid userId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        await HotelManagerAuthorization.EnsureCanManageHotelAsync(
            _hotelManagerRepository,
            userId,
            hotelId,
            isAdmin,
            cancellationToken);

        var bookings = await _bookingRepository.GetByHotelIdAsync(
            hotelId,
            cancellationToken);

        return bookings.Select(MapToDto).ToList();
    }

    public async Task<List<BookingDto>> GetMyBookingsAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var bookings = await _bookingRepository.GetByUserIdAsync(
            userId,
            cancellationToken);

        return bookings.Select(MapToDto).ToList();
    }

    public async Task CancelBookingAsync(
        Guid bookingId,
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var booking = await _bookingRepository.GetByIdAsync(
            bookingId,
            cancellationToken);

        if (booking == null)
            throw new KeyNotFoundException("Booking not found.");

        if (booking.UserId != userId)
            throw new UnauthorizedAccessException(
                "You cannot cancel this booking.");

        if (booking.Status != BookingStatus.Submitted &&
            booking.Status != BookingStatus.Approved)
            throw new InvalidOperationException(
                "Booking cannot be cancelled in its current state.");

        if (booking.CheckIn <= DateTime.UtcNow)
            throw new InvalidOperationException(
                "Bookings cannot be cancelled after check-in.");

        BookingStateTransitions.EnsureTransition(
            booking.Status,
            BookingStatus.Cancelled);

        if (booking.PaymentStatus == PaymentStatus.Paid &&
            _paymentService is not null)
        {
            await _paymentService.RefundAsync(
                booking.Id,
                userId,
                cancellationToken);
        }

        booking.Status = BookingStatus.Cancelled;

        await _bookingRepository.UpdateAsync(booking, cancellationToken);

        if (_bookingNotificationService is not null)
        {
            await _bookingNotificationService.SendStatusChangedAsync(
                booking.UserId,
                booking.Id,
                booking.Hotel.Name,
                BookingStatus.Cancelled,
                cancellationToken);
        }

        if (_inAppNotificationService is not null)
        {
            await TryNotifyInAppAsync(
                bookingId,
                () => _inAppNotificationService.NotifyBookingStatusChangedAsync(
                    booking.UserId,
                    booking.Id,
                    booking.Hotel.Name,
                    BookingStatus.Cancelled,
                    cancellationToken),
                cancellationToken);
        }
    }

    public async Task<int> CompleteExpiredApprovedBookingsAsync(
        DateTime? now = null,
        CancellationToken cancellationToken = default)
    {
        return await _bookingRepository
            .CompleteExpiredApprovedBookingsAsync(
                now ?? DateTime.UtcNow,
                cancellationToken);
    }

    private async Task TryNotifyInAppAsync(
        Guid bookingId,
        Func<Task> notify,
        CancellationToken cancellationToken)
    {
        try
        {
            await notify();
        }
        catch (OperationCanceledException) when (
            cancellationToken.IsCancellationRequested)
        {
        }
        catch (Exception exception)
        {
            _logger?.LogError(
                exception,
                "Could not create in-app notification for booking {BookingId}.",
                bookingId);
        }
    }

    public Task<int> ExpireUnpaidBookingsAsync(
        DateTime? now = null,
        CancellationToken cancellationToken = default)
    {
        var utcNow = now ?? DateTime.UtcNow;
        if (utcNow.Kind != DateTimeKind.Utc)
        {
            utcNow = utcNow.Kind == DateTimeKind.Local
                ? utcNow.ToUniversalTime()
                : DateTime.SpecifyKind(utcNow, DateTimeKind.Utc);
        }

        return _bookingRepository.ExpireUnpaidSubmittedBookingsAsync(
            utcNow - UnpaidBookingLifetime,
            cancellationToken);
    }

    public async Task<BookingDto?> GetBookingForUserAsync(
        Guid bookingId,
        Guid userId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        var booking = await _bookingRepository.GetByIdAsync(
            bookingId,
            cancellationToken);

        if (booking == null)
            return null;

        if (!isAdmin && booking.UserId != userId)
        {
            await HotelManagerAuthorization.EnsureCanManageHotelAsync(
                _hotelManagerRepository,
                userId,
                booking.HotelId,
                isAdmin,
                cancellationToken);
        }

        return MapToDto(booking);
    }

    internal static BookingDto MapToDto(Booking booking)
    {
        return new BookingDto
        {
            Id = booking.Id,
            UserId = booking.UserId,
            HotelId = booking.HotelId,
            HotelName = booking.Hotel.Name,
            RoomId = booking.RoomId,
            RoomNumber = booking.Room.RoomNumber,
            RoomTypeName = booking.Room.RoomType.Name,
            CheckIn = booking.CheckIn,
            CheckOut = booking.CheckOut,
            NumberOfGuests = booking.NumberOfGuests,
            PricePerNight = booking.PricePerNight,
            TotalPrice = booking.TotalPrice,
            Status = booking.Status,
            PaymentStatus = booking.PaymentStatus,
            RefundedAmount = booking.RefundedAmount
        };
    }

}
