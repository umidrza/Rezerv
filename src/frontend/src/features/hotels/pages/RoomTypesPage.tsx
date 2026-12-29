import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowRight, Info } from "lucide-react";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import EmptyState from "../../../shared/components/EmptyState";
import LoadingState from "../../../shared/components/LoadingState";
import PropertyManagementHeader from "../components/PropertyManagementHeader";
import RoomTypeCard from "../components/RoomTypeCard";
import { useMyHotels } from "../hooks/useMyHotels";
import { useRoomTypes } from "../hooks/useRoomTypes";
import { newRoomTypePath } from "../../../shared/routing/routes";

export default function RoomTypesPage() {
  const [searchParams] = useSearchParams();
  const requestedHotelId = searchParams.get("hotelId") ?? "";
  const { hotels, loading: hotelsLoading, error: hotelsError } = useMyHotels();
  const [selectedHotelId, setSelectedHotelId] = useState(requestedHotelId);
  const selectedHotel =
    hotels.find((hotel) => hotel.id === selectedHotelId) ??
    hotels.find((hotel) => hotel.id === requestedHotelId) ??
    hotels[0];
  const activeHotelId = selectedHotel?.id ?? "";
  const {
    roomTypes,
    loading: roomTypesLoading,
    error: roomTypesError,
  } = useRoomTypes(activeHotelId);

  if (hotelsLoading) {
    return <LoadingState message="Loading your hotels..." />;
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PropertyManagementHeader
        title="Room Types"
        description={
          selectedHotel
            ? `Manage room categories and physical rooms at ${selectedHotel.name}.`
            : "Manage your hotel's room categories and physical rooms."
        }
        action={
          <Link
            to={newRoomTypePath(activeHotelId || undefined)}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            + Add Room Type
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        }
      />

      {hotelsError && (
        <div className="mb-4">
          <ErrorMessage message={hotelsError} />
        </div>
      )}
      {roomTypesError && (
        <div className="mb-4">
          <ErrorMessage message={roomTypesError} />
        </div>
      )}

      {hotels.length > 1 && (
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <label
            htmlFor="room-type-hotel"
            className="text-xs font-semibold text-muted-foreground"
          >
            Hotel
          </label>
          <select
            id="room-type-hotel"
            value={activeHotelId}
            onChange={(event) => setSelectedHotelId(event.target.value)}
            className="field-control min-w-56 max-w-full"
          >
            {hotels.map((hotel) => (
              <option key={hotel.id} value={hotel.id}>
                {hotel.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="mb-5 flex items-start gap-3 rounded-xl border border-brand-primary/30 bg-brand-subtle px-4 py-3 text-xs leading-5 text-brand-accent-text">
        <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
        <p>
          Each <strong>Room Type</strong> defines a sellable category. Creating
          one also adds its initial physical rooms, which you can manage from
          the availability page.
        </p>
      </div>

      {!hotels.length ? (
        <EmptyState
          title="No hotels available"
          message="Add or get assigned to a hotel before creating room types."
          className="rounded-xl border border-border bg-card p-10 text-center"
        />
      ) : roomTypesLoading ? (
        <LoadingState message="Loading room types..." />
      ) : roomTypes.length === 0 ? (
        <EmptyState
          title="No room types yet"
          message="Create a room type to start organizing this hotel's physical rooms."
          className="rounded-xl border border-border bg-card p-10 text-center"
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {roomTypes.map((roomType) => (
            <RoomTypeCard
              key={roomType.id}
              roomType={roomType}
              fallbackImageUrl={selectedHotel?.primaryImageUrl ?? null}
            />
          ))}
        </div>
      )}
    </div>
  );
}
