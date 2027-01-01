import { useCallback, useState } from "react";
import { Check, X } from "lucide-react";
import ConfirmDialog from "../../../shared/components/ConfirmDialog";
import EmptyState from "../../../shared/components/EmptyState";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import LoadingState from "../../../shared/components/LoadingState";
import { getAssetUrl } from "../../../shared/api/client";
import SuccessMessage from "../../../shared/components/SuccessMessage";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { getErrorMessage } from "../../../shared/lib/getErrorMessage";
import {
  approveHotelRegistration,
  getPendingHotelRegistrations,
  rejectHotelRegistration,
} from "../api/hotelRegistrationService";
import type { HotelRegistration } from "../types/hotelRegistration";

export default function HotelRegistrationReviewPage() {
  const [savingId, setSavingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [confirmRegistration, setConfirmRegistration] =
    useState<HotelRegistration | null>(null);
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");
  const fetchPending = useCallback(
    (signal: AbortSignal) => getPendingHotelRegistrations(signal),
    [],
  );
  const registrations = useAsyncData<HotelRegistration[]>({
    fetchData: fetchPending,
    fallbackError: "Unable to load registrations awaiting review.",
    initialData: [],
  });

  async function handleApprove() {
    if (!confirmRegistration) return;
    const registration = confirmRegistration;
    setConfirmRegistration(null);
    setSavingId(registration.id);
    setActionError("");
    setSuccess("");

    try {
      await approveHotelRegistration(registration.id);
      registrations.setData((current) =>
        current.filter((item) => item.id !== registration.id),
      );
      setSuccess(`${registration.data.name || "Hotel"} was approved.`);
    } catch (error) {
      setActionError(getErrorMessage(error, "Unable to approve this hotel."));
    } finally {
      setSavingId(null);
    }
  }

  async function handleReject(registration: HotelRegistration) {
    const reason = rejectionReason.trim();
    if (!reason) {
      setActionError("Add a reason before rejecting this registration.");
      return;
    }

    setSavingId(registration.id);
    setActionError("");
    setSuccess("");
    try {
      await rejectHotelRegistration(registration.id, reason);
      registrations.setData((current) =>
        current.filter((item) => item.id !== registration.id),
      );
      setRejectingId(null);
      setRejectionReason("");
      setSuccess(`${registration.data.name || "Hotel"} was returned to its manager.`);
    } catch (error) {
      setActionError(getErrorMessage(error, "Unable to reject this hotel."));
    } finally {
      setSavingId(null);
    }
  }

  if (registrations.loading) {
    return <LoadingState message="Loading hotel registrations..." />;
  }

  return (
    <div className="page-container">
      <header className="mb-6">
        <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-primary">
          Property management
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Hotel Registrations
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review manager-submitted property details before publication.
        </p>
      </header>

      {(registrations.error || actionError) && (
        <div className="mb-4" role="alert">
          <ErrorMessage
            message={actionError || registrations.error}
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

      {registrations.data.length === 0 ? (
        <EmptyState
          title="No registrations to review"
          message="New hotel submissions will appear here."
          className="rounded-xl border border-border bg-card p-10 text-center shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
          messageClassName="text-muted-foreground"
        />
      ) : (
        <ul className="space-y-4">
          {registrations.data.map((registration) => (
            <li
              key={registration.id}
              className="rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-5"
            >
              <article>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">
                      {registration.data.name || "Untitled hotel"}
                    </h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {registration.data.hotelType || "Type not specified"}
                      {registration.data.starRating
                        ? ` · ${registration.data.starRating} stars`
                        : ""}
                      {" · "}
                      Submitted {new Date(registration.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      disabled={savingId !== null}
                      onClick={() => setConfirmRegistration(registration)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-3 text-xs font-semibold text-white hover:bg-brand-primary-dark disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <Check size={14} /> Approve
                    </button>
                    <button
                      type="button"
                      disabled={savingId !== null}
                      onClick={() => {
                        setRejectingId(registration.id);
                        setRejectionReason("");
                        setActionError("");
                      }}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-muted-foreground hover:bg-background disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <X size={14} /> Request Changes
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 rounded-lg bg-background p-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
                  <ReviewValue label="Address" value={registration.data.address} />
                  <ReviewValue
                    label="City / Country"
                    value={[registration.data.city, registration.data.country]
                      .filter(Boolean)
                      .join(", ")}
                  />
                  <ReviewValue label="Contact Email" value={registration.data.contactEmail} />
                  <ReviewValue label="Contact Phone" value={registration.data.contactPhone} />
                  <ReviewValue
                    label="Facilities"
                    value={registration.data.facilities.join(", ")}
                  />
                  <ReviewValue
                    label="Check-in / Check-out"
                    value={`${registration.data.checkInTime || "—"} / ${registration.data.checkOutTime || "—"}`}
                  />
                  <ReviewValue
                    label="Cancellation Policy"
                    value={registration.data.cancellationPolicy}
                  />
                  <ReviewValue
                    label="House Rules"
                    value={registration.data.houseRules}
                  />
                  <ReviewValue
                    label="Description"
                    value={registration.data.description}
                  />
                </div>

                {registration.data.imageUrls.length > 0 && (
                  <div className="mt-4">
                    <h3 className="mb-2 text-xs font-semibold text-foreground">
                      Submitted Images
                    </h3>
                    <ul className="flex flex-wrap gap-2">
                      {registration.data.imageUrls.map((imageUrl, index) => (
                        <li key={`${imageUrl}-${index}`}>
                          <a
                            href={getAssetUrl(imageUrl)}
                            target="_blank"
                            rel="noreferrer"
                            className="block overflow-hidden rounded-lg border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                            aria-label={`Open submitted property image ${index + 1} in a new tab`}
                          >
                            <img
                              src={getAssetUrl(imageUrl)}
                              alt={`Submitted property image ${index + 1}`}
                              className="h-20 w-28 object-cover"
                              loading="lazy"
                            />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {rejectingId === registration.id && (
                  <div className="mt-4 rounded-lg border border-brand-primary/30 bg-brand-subtle p-3">
                    <label
                      htmlFor={`rejection-reason-${registration.id}`}
                      className="mb-2 block text-xs font-semibold text-foreground"
                    >
                      Explain what the manager should change
                    </label>
                    <textarea
                      id={`rejection-reason-${registration.id}`}
                      value={rejectionReason}
                      onChange={(event) => setRejectionReason(event.target.value)}
                      maxLength={2000}
                      rows={3}
                      className="field-control min-h-20 resize-y py-2.5"
                      required
                    />
                    <div className="mt-2 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setRejectingId(null);
                          setActionError("");
                        }}
                        className="min-h-9 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-muted-foreground hover:bg-background"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={savingId !== null}
                        onClick={() => void handleReject(registration)}
                        className="min-h-9 rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-3 text-xs font-semibold text-white hover:bg-brand-primary-dark disabled:opacity-60"
                      >
                        {savingId === registration.id ? "Sending..." : "Send Feedback"}
                      </button>
                    </div>
                  </div>
                )}
              </article>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={confirmRegistration !== null}
        title="Approve this hotel?"
        description="The property will be created and made available for management and reservations."
        confirmLabel="Approve Hotel"
        onCancel={() => setConfirmRegistration(null)}
        onConfirm={() => void handleApprove()}
      />
    </div>
  );
}

function ReviewValue({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap break-words text-foreground">
        {value || "Not provided"}
      </dd>
    </div>
  );
}
