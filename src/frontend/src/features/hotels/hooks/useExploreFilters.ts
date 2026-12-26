import { useState } from "react";

import type { ExploreFilterKey } from "../components/ExploreFiltersSidebar";

export function useExploreFilters(
  setMinimumAverageRating: (value: string) => void,
  setStarRating: (value: string) => void,
) {
  const [freeCancellation, setFreeCancellation] = useState(true);
  const [breakfast, setBreakfast] = useState(false);
  const [wonderful, setWonderful] = useState(true);
  const [veryGood, setVeryGood] = useState(false);
  const [fiveStar, setFiveStar] = useState(true);
  const [fourStar, setFourStar] = useState(true);
  const [hotelResort, setHotelResort] = useState(true);
  const [boutiqueVilla, setBoutiqueVilla] = useState(false);
  const [swimmingPool, setSwimmingPool] = useState(true);
  const [spa, setSpa] = useState(false);
  const [airportShuttle, setAirportShuttle] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  function resetFilters() {
    setFreeCancellation(false);
    setBreakfast(false);
    setWonderful(false);
    setVeryGood(false);
    setFiveStar(false);
    setFourStar(false);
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
        setWonderful(value);
        setMinimumAverageRating(value ? "4.5" : "");
        break;
      case "veryGood":
        setVeryGood(value);
        break;
      case "fiveStar":
        setFiveStar(value);
        setStarRating(value ? "5" : "");
        break;
      case "fourStar":
        setFourStar(value);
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
