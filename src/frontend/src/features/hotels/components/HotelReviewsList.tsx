
import type { HotelReview } from "../types/hotelReview";
import LoadingState from "../../../shared/components/LoadingState";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import { formatBookingDate } from "../../bookings";

interface HotelReviewsListProps {
    reviews: HotelReview[];
    loading: boolean;
    error: string | null;
}

export default function HotelReviewsList({
    reviews,
    loading,
    error,
}: HotelReviewsListProps) {
    if (loading) {
        return <LoadingState message="Loading reviews..." />;
    }

    if (error) {
        return <ErrorMessage message={error} />;
    }

    return (
        <section className="mt-10">
            <h2 className="mb-6 text-2xl font-bold text-foreground">
                Guest Reviews ({reviews.length})
            </h2>

            {reviews.length === 0 ? (
                <p className="text-muted-foreground">
                    No reviews yet. Be the first to review this hotel!
                </p>
            ) : (
                <div className="space-y-4">
                    {reviews.map((review) => (
                        <article
                            key={review.id}
                            className="rounded-xl border border-border bg-card p-5"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h3 className="font-semibold text-foreground">
                                    {review.userName}
                                </h3>

                                <span className="text-sm text-muted-foreground">
                                    {formatBookingDate(review.createdAt)}
                                </span>
                            </div>

                            <div className="mt-2 text-amber-700 dark:text-amber-300">
                                {"★".repeat(review.rating)}
                                <span className="text-muted-foreground">
                                    {"★".repeat(5 - review.rating)}
                                </span>
                            </div>

                            <p className="mt-3 leading-7 text-foreground">
                                {review.comment}
                            </p>
                        </article>
                    ))}
                </div>
            )}
        </section>
    );
}
