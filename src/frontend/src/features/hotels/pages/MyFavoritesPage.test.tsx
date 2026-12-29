import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";

import API_BASE_URL from "../../../shared/api/client";
import { createTestHotel, createTestRoomType } from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import MyFavoritesPage from "./MyFavoritesPage";

describe("MyFavoritesPage", () => {
  it("filters saved hotels and removes a favorite", async () => {
    const fiveStarHotel = createTestHotel({
      id: "five-star",
      name: "Five Star Hotel",
      city: "Baku",
      starRating: 5,
    });
    const fourStarHotel = createTestHotel({
      id: "four-star",
      name: "Four Star Hotel",
      city: "Paris",
      starRating: 4,
    });
    server.use(
      http.get(`${API_BASE_URL}/favorites`, () =>
        HttpResponse.json([fiveStarHotel, fourStarHotel]),
      ),
      http.get(`${API_BASE_URL}/roomtypes/hotel/:hotelId`, ({ params }) =>
        HttpResponse.json([
          createTestRoomType({ hotelId: String(params.hotelId), pricePerNight: 180 }),
        ]),
      ),
      http.delete(`${API_BASE_URL}/favorites/:hotelId`, () =>
        new HttpResponse(null, { status: 204 }),
      ),
    );
    const user = userEvent.setup();

    renderWithProviders(<MyFavoritesPage />);

    expect(await screen.findByText("2 saved")).toBeInTheDocument();
    const pageTitle = screen.getByRole("heading", { name: "My Favorites" });
    const page = pageTitle.closest(".min-h-screen");
    expect(pageTitle.className).toContain("text-[24px]");
    expect(page).toHaveClass("bg-background");
    expect(page?.querySelector(".mx-auto.w-full")?.className).toContain("max-w-[1350px]");
    expect(screen.getByRole("heading", { name: "Five Star Hotel" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Four Star Hotel" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "List view" }));
    expect(screen.getByRole("button", { name: "List view" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Grid view" }));

    await user.selectOptions(screen.getByLabelText("Star rating"), "5");
    expect(screen.getByRole("heading", { name: "Five Star Hotel" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Four Star Hotel" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove from favorites" }));
    expect(await screen.findByText("1 saved")).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "No matching hotels" })).toBeInTheDocument();
  });
});
