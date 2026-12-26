import { describe, expect, it } from "vitest";

import {
  filtersFromSearchParams,
  initialSearchFilters,
  pageFromSearchParams,
  searchParamsFromFilters,
} from "./hotelSearchUtils";

describe("hotel search utilities", () => {
  it("restores filters and page values from URL parameters", () => {
    const params = new URLSearchParams(
      "city=Paris&country=France&guests=3&starRating=5&page=4",
    );

    expect(filtersFromSearchParams(params)).toEqual({
      ...initialSearchFilters,
      city: "Paris",
      country: "France",
      guests: "3",
      starRating: "5",
    });
    expect(pageFromSearchParams(params)).toBe(4);
  });

  it("builds URL parameters while omitting empty values", () => {
    const params = searchParamsFromFilters({
      ...initialSearchFilters,
      city: "Rome",
      sortBy: "AverageRating",
    }, 2);

    expect(params.toString()).toBe("city=Rome&sortBy=AverageRating&page=2");
  });

  it("defaults invalid pages to the first page", () => {
    expect(pageFromSearchParams(new URLSearchParams("page=0"))).toBe(1);
    expect(pageFromSearchParams(new URLSearchParams("page=nope"))).toBe(1);
  });
});
