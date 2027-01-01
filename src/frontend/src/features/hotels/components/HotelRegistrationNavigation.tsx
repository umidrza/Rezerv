import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Link } from "react-router";
import { routes } from "../../../shared/routing/routes";
import { hotelRegistrationSteps } from "../constants/hotelRegistration";

export function HotelRegistrationProgress({
  step,
  isEditable,
  onStepChange,
}: {
  step: number;
  isEditable: boolean;
  onStepChange: (step: number) => void;
}) {
  return (
    <ol
      aria-label="Hotel registration progress"
      className="mb-4 grid grid-cols-2 gap-2 rounded-xl border border-border bg-card p-2 sm:grid-cols-3 lg:grid-cols-6"
    >
      {hotelRegistrationSteps.map((label, index) => {
        const isCurrent = index === step;
        const isComplete = index < step;
        return (
          <li key={label}>
            <button
              type="button"
              onClick={() =>
                (index < step || !isEditable) && onStepChange(index)
              }
              aria-current={isCurrent ? "step" : undefined}
              aria-label={`Step ${index + 1}: ${label}${isComplete ? ", completed" : ""}`}
              disabled={isEditable && index >= step}
              className={`flex h-9 w-full items-center gap-2 rounded-lg px-2 text-left text-[11px] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                isCurrent
                  ? "bg-brand-subtle text-brand-accent-text"
                  : isComplete
                    ? "bg-surface-hover text-muted-foreground"
                    : "bg-background text-muted-foreground"
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] ${
                  isCurrent
                    ? "border-brand-primary bg-brand-primary dark:text-brand-primary-foreground text-white"
                    : "border-input bg-card text-muted-foreground"
                }`}
              >
                {isComplete ? <Check size={12} /> : index + 1}
              </span>
              <span className="truncate">{label}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export function HotelRegistrationActions({
  step,
  saving,
  uploadingImages,
  isEditable,
  onPrevious,
  onSaveDraft,
  onNext,
  onSubmit,
}: {
  step: number;
  saving: boolean;
  uploadingImages: boolean;
  isEditable: boolean;
  onPrevious: () => void;
  onSaveDraft: () => void;
  onNext: () => void;
  onSubmit: () => void;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <button
        type="button"
        disabled={step === 0 || saving || uploadingImages}
        onClick={onPrevious}
        className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground hover:bg-background disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <ArrowLeft size={15} /> Previous
      </button>

      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        {isEditable && (
          <button
            type="button"
            disabled={saving || uploadingImages}
            onClick={onSaveDraft}
            className="min-h-10 rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground hover:bg-background disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {saving ? "Saving..." : "Save as Draft"}
          </button>
        )}
        {step < hotelRegistrationSteps.length - 1 ? (
          <button
            type="button"
            disabled={isEditable && (saving || uploadingImages)}
            onClick={onNext}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-4 text-xs font-semibold text-white hover:bg-brand-primary-dark disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Next Step <ArrowRight size={15} />
          </button>
        ) : isEditable ? (
          <button
            type="button"
            disabled={saving || uploadingImages}
            onClick={onSubmit}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-4 text-xs font-semibold text-white hover:bg-brand-primary-dark disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {saving ? "Submitting..." : "Submit for Review"}
            <ArrowRight size={15} />
          </button>
        ) : (
          <Link
            to={routes.myHotels}
            className="inline-flex min-h-10 items-center rounded-lg bg-brand-primary px-4 text-xs font-semibold text-brand-primary-foreground hover:bg-brand-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Back to My Hotels
          </Link>
        )}
      </div>
    </div>
  );
}
