import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, delay, http } from "msw";
import { describe, expect, it } from "vitest";
import API_BASE_URL from "../../../shared/api/client";
import { createTestHotelReview } from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import HotelReviewsList from "./HotelReviewsList";
import HotelReviewForm from "./HotelReviewForm";
import { useHotelReviews } from "../hooks/useHotelReviews";

describe("HotelReviewForm with useHotelReviews", () => {
    it("rejects whitespace-only comments without submitting to the API", async () => {
        let submissionCount = 0;
        configureReviewApi();
        server.use(
            http.post(`${API_BASE_URL}/hotels/:hotelId/reviews`, () => {
                submissionCount += 1;
                return HttpResponse.json(createTestHotelReview());
            })
        );
        const user = userEvent.setup();

        render(<ReviewFormHarness />);

        expect(await screen.findByText("Review eligible")).toBeInTheDocument();
        expect(screen.getByLabelText("Your Review")).toHaveAttribute(
            "maxLength",
            "1000"
        );
        await user.type(screen.getByLabelText("Your Review"), "   ");
        await user.click(screen.getByRole("button", { name: "Submit Review" }));

        expect(await screen.findByRole("alert"))
            .toHaveTextContent("Please write a review.");
        expect(submissionCount).toBe(0);
    });

    it("submits the chosen rating and trimmed comment, then updates the review list", async () => {
        let submittedReview: { rating: number; comment: string } | undefined;
        configureReviewApi();
        server.use(
            http.post(`${API_BASE_URL}/hotels/:hotelId/reviews`, async ({ request }) => {
                const reviewRequest = await request.json() as {
                    rating: number;
                    comment: string;
                };
                submittedReview = reviewRequest;
                await delay(80);
                return HttpResponse.json(createTestHotelReview({
                    id: "created-review",
                    rating: reviewRequest.rating,
                    comment: reviewRequest.comment,
                    userName: "Current Guest",
                }));
            })
        );
        const user = userEvent.setup();

        render(<ReviewFormHarness />);

        expect(await screen.findByText("Review eligible")).toBeInTheDocument();
        expect(screen.getAllByRole("button", { name: /^Rate \d out of 5$/ }))
            .toHaveLength(5);
        await user.click(screen.getByRole("button", { name: "Rate 3 out of 5" }));
        await user.type(screen.getByLabelText("Your Review"), "  Clean and quiet.  ");
        await user.click(screen.getByRole("button", { name: "Submit Review" }));

        expect(screen.getByRole("button", { name: "Submitting..." }))
            .toBeDisabled();
        expect(await screen.findByRole("heading", {
            name: "Guest Reviews (1)",
        })).toBeInTheDocument();
        expect(screen.getByText("Clean and quiet.")).toBeInTheDocument();
        expect(submittedReview).toEqual({
            rating: 3,
            comment: "Clean and quiet.",
        });
        expect(screen.getByText("Review no longer eligible"))
            .toBeInTheDocument();
        expect(screen.getByLabelText("Your Review")).toHaveValue("");
    });

    it("shows API errors while retaining the user's review for correction", async () => {
        configureReviewApi();
        server.use(
            http.post(`${API_BASE_URL}/hotels/:hotelId/reviews`, () =>
                HttpResponse.json(
                    { message: "You must complete an approved stay first." },
                    { status: 403 }
                )
            )
        );
        const user = userEvent.setup();

        render(<ReviewFormHarness />);

        await user.type(
            await screen.findByLabelText("Your Review"),
            "A review that should be rejected."
        );
        await user.click(screen.getByRole("button", { name: "Submit Review" }));

        const alerts = await screen.findAllByRole("alert");
        expect(alerts.some((alert) =>
            alert.textContent?.includes("You must complete an approved stay first.")
        )).toBe(true);
        expect(screen.getByLabelText("Your Review"))
            .toHaveValue("A review that should be rejected.");
        expect(screen.getByText("Review eligible")).toBeInTheDocument();
    });

    it("surfaces errors when the review list cannot be loaded", async () => {
        server.use(
            http.get(`${API_BASE_URL}/hotels/:hotelId/reviews`, () =>
                HttpResponse.json(
                    { message: "Reviews are unavailable." },
                    { status: 500 }
                )
            ),
            http.get(`${API_BASE_URL}/hotels/:hotelId/reviews/eligibility`, () =>
                HttpResponse.json(true)
            )
        );

        render(<ReviewFormHarness />);

        expect(await screen.findByRole("alert"))
            .toHaveTextContent("Reviews are unavailable.");
    });
});

function configureReviewApi() {
    server.use(
        http.get(`${API_BASE_URL}/hotels/:hotelId/reviews`, () =>
            HttpResponse.json([])
        ),
        http.get(`${API_BASE_URL}/hotels/:hotelId/reviews/eligibility`, () =>
            HttpResponse.json(true)
        )
    );
}

function ReviewFormHarness() {
    const {
        reviews,
        loading,
        error,
        submitting,
        submitReview,
        canReview,
    } = useHotelReviews("hotel-1", true);

    return (
        <>
            <p>{canReview ? "Review eligible" : "Review no longer eligible"}</p>
            <HotelReviewForm onSubmit={submitReview} submitting={submitting} />
            <HotelReviewsList reviews={reviews} loading={loading} error={error} />
        </>
    );
}
