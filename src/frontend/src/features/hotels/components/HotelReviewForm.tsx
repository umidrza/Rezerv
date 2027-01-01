import { useState } from "react";
import type { CreateHotelReviewRequest, HotelReview } from "../types/hotelReview";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import FormField from "../../../shared/components/FormField";
import { getErrorMessage } from "../../../shared/lib/getErrorMessage";

interface HotelReviewFormProps {
  onSubmit: (data: CreateHotelReviewRequest) => Promise<HotelReview>;
  submitting: boolean;
}

export default function HotelReviewForm({
  onSubmit,
  submitting,
}: HotelReviewFormProps) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!comment.trim()) {
      setError("Please write a review.");
      return;
    }

    try {
      await onSubmit({
        rating,
        comment: comment.trim(),
      });

      setRating(5);
      setComment("");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to submit review."));
    }
  };

  return (
    <section className="mt-10 rounded-xl border border-border bg-card p-6">
      <h2 className="text-xl font-bold text-foreground">Write a Review</h2>

      <form onSubmit={handleSubmit} className="mt-5 space-y-5">
        <fieldset>
          <legend className="mb-2 block text-sm font-medium text-foreground">
            Your Rating
          </legend>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
                aria-pressed={rating === value}
                className={`text-3xl ${
                  value <= rating ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground"
                }`}
                aria-label={`Rate ${value} out of 5`}
              >
                ★
              </button>
            ))}
          </div>
        </fieldset>

        <FormField
          label="Your Review"
          htmlFor="review-comment"
          labelClassName="mb-2 block text-sm font-medium text-foreground"
        >
          <textarea
            id="review-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={1000}
            rows={4}
            placeholder="Share your experience..."
            className="w-full rounded-lg border border-input p-3 outline-none focus:border-brand-primary focus:ring-2 focus:ring-orange-100"
          />

          <p className="mt-1 text-right text-xs text-muted-foreground">
            {comment.length}/1000
          </p>
        </FormField>

        {error && (
          <ErrorMessage message={error} className="text-sm text-red-600 dark:text-red-300" />
        )}

        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-5 py-2.5 font-medium text-white transition hover:bg-brand-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? "Submitting..." : "Submit Review"}
        </button>
      </form>
    </section>
  );
}
