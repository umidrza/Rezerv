import { useEffect, useState } from "react";

import { getRoomTypesByHotel } from "../../../services/hotelService";

export function useLowestRoomPrice(hotelId: string, enabled: boolean) {
  const [lowestPrice, setLowestPrice] = useState<number | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let active = true;
    getRoomTypesByHotel(hotelId)
      .then((roomTypes) => {
        if (!active) return;
        const prices = roomTypes
          .map((roomType) => roomType.pricePerNight)
          .filter((price) => Number.isFinite(price));
        setLowestPrice(prices.length > 0 ? Math.min(...prices) : null);
      })
      .catch(() => {
        if (active) setLowestPrice(null);
      });

    return () => {
      active = false;
    };
  }, [enabled, hotelId]);

  return lowestPrice;
}
