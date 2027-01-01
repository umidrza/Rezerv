import type { ReactNode } from "react";

import type { RegistrationForm } from "../types/hotelRegistration";

export default function HotelRegistrationReviewStep({
  form,
}: {
  form: RegistrationForm;
}) {
  return (
    <div className="space-y-4">
      <ReviewSection title="Basic Information">
        <ReviewRow label="Hotel Name" value={form.name} />
        <ReviewRow label="Hotel Type" value={form.hotelType} />
        <ReviewRow
          label="Star Classification"
          value={form.starRating ? `${form.starRating} Stars` : ""}
        />
        <ReviewRow label="Description" value={form.description} />
        <ReviewRow label="Contact Email" value={form.contactEmail} />
        <ReviewRow label="Contact Phone" value={form.contactPhone} />
      </ReviewSection>
      <ReviewSection title="Location">
        <ReviewRow label="Address" value={form.address} />
        <ReviewRow label="City" value={form.city} />
        <ReviewRow label="Country" value={form.country} />
      </ReviewSection>
      <ReviewSection title="Facilities & Policies">
        <ReviewRow label="Facilities" value={form.facilities.join(", ")} />
        <ReviewRow label="Check-in" value={form.checkInTime} />
        <ReviewRow label="Check-out" value={form.checkOutTime} />
        <ReviewRow
          label="Cancellation Policy"
          value={form.cancellationPolicy}
        />
        <ReviewRow label="House Rules" value={form.houseRules} />
      </ReviewSection>
      <ReviewSection title="Images">
        <ReviewRow
          label="Uploaded image URLs"
          value={`${form.imageUrls.length} ${form.imageUrls.length === 1 ? "image" : "images"}`}
        />
      </ReviewSection>
      <p className="rounded-lg bg-brand-subtle px-4 py-3 text-xs leading-5 text-brand-accent-text">
        Submitting sends this registration to the Rezerv administration team.
        Your property will not be published until it is approved.
      </p>
    </div>
  );
}

function ReviewSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-lg border border-border p-3">
      <h3 className="mb-2 text-xs font-semibold text-foreground">{title}</h3>
      <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-2">{children}</dl>
    </section>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="break-words text-xs font-medium text-foreground">
        {value || "Not provided"}
      </dd>
    </div>
  );
}
