import { Link } from "react-router";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import SuccessMessage from "../../../shared/components/SuccessMessage";
import LoadingState from "../../../shared/components/LoadingState";
import {
  HotelRegistrationActions,
  HotelRegistrationProgress,
} from "../components/HotelRegistrationNavigation";
import HotelRegistrationStep from "../components/HotelRegistrationStep";
import { routes } from "../../../shared/routing/routes";
import useHotelRegistrationWorkflow from "../hooks/useHotelRegistrationWorkflow";

const cardClass =
  "rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-6";

const stepTitles = [
  "Basic Information",
  "Location Details",
  "Facilities",
  "Policies",
  "Property Images",
  "Review & Submit",
];

const stepDescriptions = [
  "Core property identity and official contact details.",
  "Where guests can find your property.",
  "Select the amenities available to your guests.",
  "Set the important policies guests should know.",
  "Add property photos using publicly accessible image URLs.",
  "Check your details before sending the registration for review.",
];

export default function NewHotelRegistrationPage() {
  const {
    panelRef,
    form,
    step,
    setStep,
    adminNotes,
    loading,
    saving,
    uploadingImages,
    error,
    success,
    newImageUrl,
    setNewImageUrl,
    isEditable,
    handleInputChange,
    toggleFacility,
    handleImageFilesChange,
    addImage,
    removeImage,
    persistDraft,
    handleNext,
    handleSubmitForReview,
  } = useHotelRegistrationWorkflow();

  if (loading) {
    return <LoadingState message="Loading registration draft..." />;
  }

  return (
    <div className="page-container">
      <header className="mb-5">
        <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-primary">
          Property management
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Add New Hotel
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Complete the steps below to register your property on Rezerv.
        </p>
      </header>

      <HotelRegistrationProgress
        step={step}
        isEditable={isEditable}
        onStepChange={setStep}
      />

      {error && (
        <div className="mb-4" role="alert">
          <ErrorMessage
            message={error}
            className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 px-4 py-3 text-sm text-red-600 dark:text-red-300"
          />
        </div>
      )}
      {success && (
        <SuccessMessage
          message={success}
          className="mb-4 rounded-lg border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950 px-4 py-3 text-sm text-green-700 dark:text-green-200"
        />
      )}
      {adminNotes && (
        <div className="mb-4 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 px-4 py-3">
          <p className="text-sm font-semibold text-red-700 dark:text-red-200">
            Admin feedback on your previous submission
          </p>
          <p className="mt-1 text-sm text-red-600 dark:text-red-300">
            {adminNotes}
          </p>
        </div>
      )}

      <fieldset
        ref={panelRef}
        disabled={!isEditable}
        className={`${cardClass} min-w-0 border-0`}
        aria-labelledby="registration-step-title"
      >
        <div className="mb-4 border-b border-border pb-3">
          <h2
            id="registration-step-title"
            className="text-base font-semibold text-foreground"
          >
            Step {step + 1}: {stepTitles[step]}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {stepDescriptions[step]}
          </p>
        </div>

        <HotelRegistrationStep
          step={step}
          form={form}
          newImageUrl={newImageUrl}
          saving={saving}
          uploadingImages={uploadingImages}
          onInputChange={handleInputChange}
          onToggleFacility={toggleFacility}
          onImageFilesChange={(event) => void handleImageFilesChange(event)}
          onImageUrlChange={setNewImageUrl}
          onAddImage={addImage}
          onRemoveImage={removeImage}
        />
      </fieldset>

      <HotelRegistrationActions
        step={step}
        saving={saving}
        uploadingImages={uploadingImages}
        isEditable={isEditable}
        onPrevious={() =>
          setStep((current) => Math.max(current - 1, 0))
        }
        onSaveDraft={() => void persistDraft(true)}
        onNext={() => void handleNext()}
        onSubmit={() => void handleSubmitForReview()}
      />

      <p className="mt-4 text-xs text-muted-foreground">
        You can return to your{" "}
        <Link
          to={routes.myHotels}
          className="font-semibold text-brand-accent-text underline underline-offset-2 hover:text-brand-primary"
        >
          hotel portfolio
        </Link>{" "}
        at any time.
      </p>
    </div>
  );
}
