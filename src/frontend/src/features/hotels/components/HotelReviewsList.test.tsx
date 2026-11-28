import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HotelReviewsList from "./HotelReviewsList";
import type { HotelReview } from "../../../types/hotelReview";

const reviews: HotelReview[] = [{
    id: "review-1",
    hotelId: "hotel-1",
    userId: "user-1",
    userName: "Avery Guest",
    rating: 4,
    comment: "Comfortable and clean.",
    createdAt: "2030-10-10T00:00:00Z",
}];

describe("HotelReviewsList", () => {
    it("renders submitted review details and rating", () => {
        render(<HotelReviewsList reviews={reviews} loading={false} error={null} />);

        expect(screen.getByRole("heading", {
            name: "Guest Reviews (1)",
        })).toBeInTheDocument();
        expect(screen.getByText("Avery Guest")).toBeInTheDocument();
        expect(screen.getByText("Comfortable and clean.")).toBeInTheDocument();
        expect(screen.getByText("★★★★")).toBeInTheDocument();
    });

    it("renders a clear empty state when no reviews exist", () => {
        render(<HotelReviewsList reviews={[]} loading={false} error={null} />);

        expect(screen.getByRole("heading", {
            name: "Guest Reviews (0)",
        })).toBeInTheDocument();
        expect(screen.getByText(
            "No reviews yet. Be the first to review this hotel!"
        )).toBeInTheDocument();
    });

    it("prioritizes loading and error feedback over the review list", () => {
        const { rerender } = render(
            <HotelReviewsList reviews={reviews} loading error="Failed to load reviews." />
        );
        expect(screen.getByRole("status")).toHaveTextContent("Loading reviews...");

        rerender(
            <HotelReviewsList
                reviews={reviews}
                loading={false}
                error="Failed to load reviews."
            />
        );
        expect(screen.getByRole("alert")).toHaveTextContent("Failed to load reviews.");
        expect(screen.queryByText("Avery Guest")).not.toBeInTheDocument();
    });
});
