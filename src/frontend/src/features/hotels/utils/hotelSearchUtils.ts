/** Search criteria serialized to the URL and sent to the hotel search API. */
export interface SearchFilters {
  city: string;
  country: string;
  checkIn: string;
  checkOut: string;
  guests: string;
  starRating: string;
  minimumAverageRating: string;
  sortBy: string;
}

export const initialSearchFilters: SearchFilters = {
  city: "",
  country: "",
  checkIn: "",
  checkOut: "",
  guests: "",
  starRating: "",
  minimumAverageRating: "",
  sortBy: "Name",
};

export function filtersFromSearchParams(params: URLSearchParams): SearchFilters {
  return {
    city: params.get("city") ?? "",
    country: params.get("country") ?? "",
    checkIn: params.get("checkIn") ?? "",
    checkOut: params.get("checkOut") ?? "",
    guests: params.get("guests") ?? "",
    starRating: params.get("starRating") ?? "",
    minimumAverageRating: params.get("minimumAverageRating") ?? "",
    sortBy: params.get("sortBy") || "Name",
  };
}

export function pageFromSearchParams(params: URLSearchParams): number {
  const page = Number(params.get("page"));
  return Number.isInteger(page) && page > 0 ? page : 1;
}

export function searchParamsFromFilters(
  filters: SearchFilters,
  pageNumber: number,
): URLSearchParams {
  const params = new URLSearchParams();
  const entries: Array<[keyof SearchFilters, string]> = [
    ["city", filters.city],
    ["country", filters.country],
    ["checkIn", filters.checkIn],
    ["checkOut", filters.checkOut],
    ["guests", filters.guests],
    ["starRating", filters.starRating],
    ["minimumAverageRating", filters.minimumAverageRating],
    ["sortBy", filters.sortBy],
  ];

  entries.forEach(([key, value]) => {
    if (value) params.set(key, value);
  });

  if (pageNumber > 1) params.set("page", String(pageNumber));
  return params;
}
