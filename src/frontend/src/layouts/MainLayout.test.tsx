import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";

import MainLayout from "./MainLayout";

vi.mock("../features/auth", () => ({
  useAuth: () => ({
    isAuthenticated: true,
    isAdmin: true,
    isHotelManager: true,
  }),
}));

vi.mock("./components/Header", () => ({
  default: () => <header data-testid="header" />,
}));

vi.mock("./components/Footer", () => ({
  default: ({ className }: { className?: string }) => (
    <footer data-testid="footer" className={className} />
  ),
}));

describe("MainLayout", () => {
  it.each([
    "/dashboard",
    "/notifications",
    "/my-bookings",
    "/my-favorites",
    "/my-hotels",
    "/my-hotels/new",
    "/hotel-registrations",
    "/room-types",
    "/room-types/new",
    "/room-types/room-type-1/edit",
    "/room-types/room-type-1/rooms",
    "/room-types/room-type-1/availability",
    "/hotels/hotel-1/bookings",
    "/bookings/booking-1",
    "/profile",
    "/account-settings",
  ])("omits the footer on the sidebar page %s", (path) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="*" element={<MainLayout />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.queryByTestId("footer")).not.toBeInTheDocument();
  });

  it("keeps the footer on non-sidebar pages", () => {
    render(
      <MemoryRouter initialEntries={["/legal"]}>
        <Routes>
          <Route path="*" element={<MainLayout />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId("footer")).toBeInTheDocument();
  });
});
