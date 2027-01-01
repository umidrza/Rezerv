import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useExploreFilters } from "./useExploreFilters";

describe("useExploreFilters", () => {
  it("derives API-backed checkbox state from URL-backed search criteria", () => {
    const { result, rerender } = renderHook(
      ({ starRating, minimumAverageRating }) =>
        useExploreFilters({
          starRating,
          minimumAverageRating,
          setStarRating: vi.fn(),
          setMinimumAverageRating: vi.fn(),
        }),
      {
        initialProps: {
          starRating: "4",
          minimumAverageRating: "4.5",
        },
      },
    );

    expect(result.current.fourStar).toBe(true);
    expect(result.current.fiveStar).toBe(false);
    expect(result.current.wonderful).toBe(true);

    rerender({ starRating: "5", minimumAverageRating: "" });

    expect(result.current.fourStar).toBe(false);
    expect(result.current.fiveStar).toBe(true);
    expect(result.current.wonderful).toBe(false);
  });

  it("updates URL-backed criteria while leaving UI-only filters local", () => {
    const setStarRating = vi.fn();
    const setMinimumAverageRating = vi.fn();
    const { result } = renderHook(() =>
      useExploreFilters({
        starRating: "",
        minimumAverageRating: "",
        setStarRating,
        setMinimumAverageRating,
      }),
    );

    act(() => {
      result.current.handleFilterChange("fiveStar", true);
      result.current.handleFilterChange("wonderful", true);
      result.current.handleFilterChange("breakfast", true);
    });

    expect(setStarRating).toHaveBeenCalledWith("5");
    expect(setMinimumAverageRating).toHaveBeenCalledWith("4.5");
    expect(result.current.breakfast).toBe(true);
    expect(setStarRating).toHaveBeenCalledTimes(1);
    expect(setMinimumAverageRating).toHaveBeenCalledTimes(1);
  });
});
