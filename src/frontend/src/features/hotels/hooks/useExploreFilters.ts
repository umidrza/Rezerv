import { useState } from "react";

import type { ExploreFilterKey } from "../components/ExploreFiltersSidebar";

interface UseExploreFiltersOptions {
  starRating: string;
  minimumAverageRating: string;
  setMinimumAverageRating: (value: string) => void;
  setStarRating: (value: string) => void;
}

export function useExploreFilters({
  starRating,
  minimumAverageRating,
  setMinimumAverageRating,
  setStarRating,
}: UseExploreFiltersOptions) {
  // UI-only until matching API criteria exist: cancellation, breakfast, very good,
  // property type, and facilities.
  const [freeCancellation, setFreeCancellation] = useState(true);
  const [breakfast, setBreakfast] = useState(false);
  const [veryGood, setVeryGood] = useState(false);
  const [hotelResort, setHotelResort] = useState(true);
  const [boutiqueVilla, setBoutiqueVilla] = useState(false);
  const [swimmingPool, setSwimmingPool] = useState(true);
  const [spa, setSpa] = useState(false);
  const [airportShuttle, setAirportShuttle] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // API-backed: Wonderful maps to minimumAverageRating=4.5; star checkboxes map to starRating.
  const wonderful = minimumAverageRating === "4.5";
  const fiveStar = starRating === "5";
  const fourStar = starRating === "4";

  function resetFilters() {
    setFreeCancellation(false);
    setBreakfast(false);
    setVeryGood(false);
    setHotelResort(false);
    setBoutiqueVilla(false);
    setSwimmingPool(false);
    setSpa(false);
    setAirportShuttle(false);
    setMinimumAverageRating("");
    setStarRating("");
  }

  function handleFilterChange(key: ExploreFilterKey, value: boolean) {
    switch (key) {
      case "freeCancellation":
        setFreeCancellation(value);
        break;
      case "breakfast":
        setBreakfast(value);
        break;
      case "wonderful":
        setMinimumAverageRating(value ? "4.5" : "");
        break;
      case "veryGood":
        setVeryGood(value);
        break;
      case "fiveStar":
        setStarRating(value ? "5" : "");
        break;
      case "fourStar":
        setStarRating(value ? "4" : "");
        break;
      case "hotelResort":
        setHotelResort(value);
        break;
      case "boutiqueVilla":
        setBoutiqueVilla(value);
        break;
      case "swimmingPool":
        setSwimmingPool(value);
        break;
      case "spa":
        setSpa(value);
        break;
      case "airportShuttle":
        setAirportShuttle(value);
        break;
    }
  }

  return {
    freeCancellation,
    breakfast,
    wonderful,
    veryGood,
    fiveStar,
    fourStar,
    hotelResort,
    boutiqueVilla,
    swimmingPool,
    spa,
    airportShuttle,
    filtersOpen,
    setFiltersOpen,
    resetFilters,
    handleFilterChange,
  };
}
