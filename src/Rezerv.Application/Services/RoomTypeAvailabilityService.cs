using Rezerv.Application.DTOs.RoomType;
using Rezerv.Application.Interfaces;
using Rezerv.Application.Security;
using Rezerv.Domain.Entities;

namespace Rezerv.Application.Services;

public sealed class RoomTypeAvailabilityService : IRoomTypeAvailabilityService
{
    private readonly IRoomTypeAvailabilityRepository _availabilityRepository;
    private readonly IRoomTypeRepository _roomTypeRepository;
    private readonly IHotelManagerRepository _hotelManagerRepository;

    public RoomTypeAvailabilityService(
        IRoomTypeAvailabilityRepository availabilityRepository,
        IRoomTypeRepository roomTypeRepository,
        IHotelManagerRepository hotelManagerRepository)
    {
        _availabilityRepository = availabilityRepository;
        _roomTypeRepository = roomTypeRepository;
        _hotelManagerRepository = hotelManagerRepository;
    }

    public async Task<RoomTypeAvailabilityCalendarDto?> GetCalendarAsync(
        Guid roomTypeId,
        int year,
        int month,
        Guid userId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        var roomType = await GetAuthorizedRoomTypeAsync(
            roomTypeId,
            userId,
            isAdmin,
            cancellationToken);
        if (roomType is null)
            return null;

        if (month is < 1 or > 12)
            throw new ArgumentOutOfRangeException(nameof(month));

        var firstDate = new DateOnly(year, month, 1);
        var endDate = firstDate.AddMonths(1);
        var activeRoomCount = await _availabilityRepository.GetActiveRoomCountAsync(
            roomTypeId,
            cancellationToken);
        var reservations = await _availabilityRepository.GetBlockingReservationsAsync(
            roomTypeId,
            firstDate,
            endDate,
            cancellationToken);
        var overrides = await _availabilityRepository.GetOverridesAsync(
            roomTypeId,
            firstDate,
            endDate,
            cancellationToken);
        var reservedCounts = CountReservationsByDate(
            reservations,
            firstDate,
            endDate);
        var overridesByDate = overrides.ToDictionary(availability => availability.Date);
        var days = new List<RoomTypeAvailabilityDayDto>(
            DateTime.DaysInMonth(year, month));

        for (var date = firstDate; date < endDate; date = date.AddDays(1))
        {
            reservedCounts.TryGetValue(date, out var reservedCount);
            overridesByDate.TryGetValue(date, out var availabilityOverride);
            var availableCount = GetAvailableCount(
                activeRoomCount,
                reservedCount,
                availabilityOverride);
            days.Add(new RoomTypeAvailabilityDayDto(
                date,
                activeRoomCount,
                reservedCount,
                availableCount,
                availabilityOverride?.IsBlocked ?? false));
        }

        return new RoomTypeAvailabilityCalendarDto(
            roomType.Id,
            roomType.Name,
            activeRoomCount,
            days);
    }

    public async Task<RoomTypeAvailabilityDayDto?> SetAvailableInventoryAsync(
        Guid roomTypeId,
        UpdateRoomTypeAvailabilityRequest request,
        Guid userId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        EnsureFutureDate(request.Date);
        var roomType = await GetAuthorizedRoomTypeAsync(
            roomTypeId,
            userId,
            isAdmin,
            cancellationToken);
        if (roomType is null)
            return null;
        if (request.AvailableInventory < 0)
            throw new ArgumentOutOfRangeException(nameof(request.AvailableInventory));

        var saved = await _availabilityRepository.SetAvailableInventoryAsync(
            roomTypeId,
            request.Date,
            request.AvailableInventory,
            cancellationToken);
        if (!saved)
        {
            throw new ArgumentException(
                "Available inventory cannot exceed active rooms not already reserved.");
        }

        return await GetDayAsync(
            roomTypeId,
            request.Date,
            userId,
            isAdmin,
            cancellationToken);
    }

    public async Task<RoomTypeAvailabilityDayDto?> BlockRemainingUnitsAsync(
        Guid roomTypeId,
        BlockRoomTypeAvailabilityRequest request,
        Guid userId,
        bool isAdmin,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        EnsureFutureDate(request.Date);
        var roomType = await GetAuthorizedRoomTypeAsync(
            roomTypeId,
            userId,
            isAdmin,
            cancellationToken);
        if (roomType is null)
            return null;

        await _availabilityRepository.BlockRemainingUnitsAsync(
            roomTypeId,
            request.Date,
            cancellationToken);

        return await GetDayAsync(
            roomTypeId,
            request.Date,
            userId,
            isAdmin,
            cancellationToken);
    }

    private async Task<RoomTypeAvailabilityDayDto?> GetDayAsync(
        Guid roomTypeId,
        DateOnly date,
        Guid userId,
        bool isAdmin,
        CancellationToken cancellationToken)
    {
        var calendar = await GetCalendarAsync(
            roomTypeId,
            date.Year,
            date.Month,
            userId,
            isAdmin,
            cancellationToken);
        return calendar?.Days.FirstOrDefault(day => day.Date == date);
    }

    private async Task<RoomType?> GetAuthorizedRoomTypeAsync(
        Guid roomTypeId,
        Guid userId,
        bool isAdmin,
        CancellationToken cancellationToken)
    {
        var roomType = await _roomTypeRepository.GetByIdAsync(
            roomTypeId,
            cancellationToken);
        if (roomType is null)
            return null;

        await HotelManagerAuthorization.EnsureCanManageHotelAsync(
            _hotelManagerRepository,
            userId,
            roomType.HotelId,
            isAdmin,
            cancellationToken);
        return roomType;
    }

    private static void EnsureFutureDate(DateOnly date)
    {
        if (date < DateOnly.FromDateTime(DateTime.UtcNow))
            throw new ArgumentException("Availability can only be changed for today or a future date.");
    }

    private static Dictionary<DateOnly, int> CountReservationsByDate(
        IEnumerable<RoomTypeAvailabilityReservation> reservations,
        DateOnly fromDate,
        DateOnly toDateExclusive)
    {
        var counts = new Dictionary<DateOnly, int>();
        foreach (var reservation in reservations)
        {
            var firstReservedDate = Max(
                fromDate,
                DateOnly.FromDateTime(reservation.CheckIn));
            var lastReservedDateExclusive = Min(
                toDateExclusive,
                DateOnly.FromDateTime(reservation.CheckOut));

            for (var date = firstReservedDate;
                 date < lastReservedDateExclusive;
                 date = date.AddDays(1))
            {
                counts[date] = counts.GetValueOrDefault(date) + 1;
            }
        }

        return counts;
    }

    private static int GetAvailableCount(
        int activeRoomCount,
        int reservedCount,
        RoomTypeAvailabilityOverride? availabilityOverride)
    {
        if (availabilityOverride is null)
            return Math.Max(0, activeRoomCount - reservedCount);
        if (availabilityOverride.IsBlocked)
            return 0;

        var inventoryLimit = Math.Min(
            activeRoomCount,
            availabilityOverride.InventoryLimit);
        return Math.Max(0, inventoryLimit - reservedCount);
    }

    private static DateOnly Max(DateOnly left, DateOnly right) =>
        left >= right ? left : right;

    private static DateOnly Min(DateOnly left, DateOnly right) =>
        left <= right ? left : right;
}
