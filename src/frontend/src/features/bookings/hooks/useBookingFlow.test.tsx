import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { BookingDraft } from "../types/booking";
import { useBookingFlow } from "./useBookingFlow";

describe("useBookingFlow", () => {
  beforeEach(() => sessionStorage.clear());

  it("restores and consumes a saved booking draft after authentication", async () => {
    const draft: BookingDraft = {
      hotelId: "hotel-1",
      roomId: "room-9",
      checkIn: "2035-06-01",
      checkOut: "2035-06-03",
      numberOfGuests: 3,
    };
    sessionStorage.setItem("bookingDraft", JSON.stringify(draft));

    const initialProps = {
      hotelId: draft.hotelId,
      isAuthenticated: false,
      onLoginRequired: vi.fn<(bookingDraft: BookingDraft) => void>(),
    };
    const { result, rerender } = renderHook(
      (props: typeof initialProps) => useBookingFlow(props),
      { initialProps },
    );

    rerender({ ...initialProps, isAuthenticated: true });

    await waitFor(() => {
      expect(result.current.selectedRoomId).toBe("room-9");
      expect(result.current.checkIn).toBe("2035-06-01");
      expect(result.current.checkOut).toBe("2035-06-03");
      expect(result.current.numberOfGuests).toBe(3);
    });
    expect(sessionStorage.getItem("bookingDraft")).toBeNull();
  });

  it("discards malformed saved drafts instead of restoring untyped fields", () => {
    sessionStorage.setItem(
      "bookingDraft",
      JSON.stringify({
        hotelId: "hotel-1",
        roomId: "room-9",
        checkIn: "2035-06-01",
        checkOut: "2035-06-03",
        numberOfGuests: "3",
      }),
    );

    const { result } = renderHook(() =>
      useBookingFlow({
        hotelId: "hotel-1",
        isAuthenticated: true,
        onLoginRequired: vi.fn(),
      }),
    );

    expect(result.current.selectedRoomId).toBe("");
    expect(result.current.checkIn).toBe("");
    expect(result.current.numberOfGuests).toBe(1);
    expect(result.current.error).toBe(
      "Saved booking details could not be restored. Please enter them again.",
    );
    expect(sessionStorage.getItem("bookingDraft")).toBeNull();
  });
});
