import HotelReviewForm from "./HotelReviewForm";
import type { Hotel } from "../../../types/hotel";
import type { HotelReview, CreateHotelReviewRequest } from "../../../types/hotelReview";
import { formatBookingDate } from "../../bookings/utils/bookingUtils";

interface HotelReviewsState {
  reviews: HotelReview[];
  submitting: boolean;
  eligibilityLoading: boolean;
  canReview: boolean;
  submitReview: (data: CreateHotelReviewRequest) => Promise<HotelReview>;
}

interface HotelReviewsSectionProps {
  hotel: Hotel;
  isAuthenticated: boolean;
  isCustomer: boolean;
  reviewsState: HotelReviewsState;
}

export default function HotelReviewsSection({
  hotel,
  isAuthenticated,
  isCustomer,
  reviewsState,
}: HotelReviewsSectionProps) {
  return (
    <section>
      <div className="flex items-center justify-between">
        <h2 aria-label={`Guest Reviews (${reviewsState.reviews.length})`} className="text-[24px] font-bold leading-8 tracking-[-0.25px] text-[#18181b]">Guest Reviews</h2>
        <span className="rounded-[10px] bg-[#c84b09] px-3 py-1 text-[14px] font-semibold text-white">{hotel.averageRating.toFixed(1)} / 10 Wonderful</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 rounded-[16px] border border-[#e4e4e7] bg-white p-4">
        {[["Cleanliness", "9.7"], ["Location", "9.6"], ["Service", "9.5"], ["Value", "9.2"]].map(([label, value]) => (
          <div key={label} className="flex items-center justify-between text-[13px]">
            <span className="font-medium text-[#52525b]">{label}</span>
            <span className="font-medium text-[#18181b]">{value}</span>
          </div>
        ))}
      </div>
      {reviewsState.reviews.slice(0, 2).map((review) => (
        <article key={review.id} className="mt-3 rounded-[16px] border border-[#e4e4e7] bg-white p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-semibold text-[#18181b]">{review.userName}</h3>
            <span className="text-[12px] text-[#71717a]">{formatBookingDate(review.createdAt)}</span>
          </div>
          <p className="mt-2 text-[13px] leading-5 text-[#52525b]">{review.comment}</p>
        </article>
      ))}
      {reviewsState.reviews.length === 0 && (
        <p className="mt-3 text-[14px] text-[#71717a]">No reviews yet. Be the first to review this hotel!</p>
      )}
      {isAuthenticated && isCustomer && !reviewsState.eligibilityLoading && reviewsState.canReview && (
        <HotelReviewForm onSubmit={reviewsState.submitReview} submitting={reviewsState.submitting} />
      )}
    </section>
  );
}
