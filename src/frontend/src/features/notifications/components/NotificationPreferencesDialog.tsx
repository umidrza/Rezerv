import { X } from "lucide-react";
import ErrorMessage from "../../../shared/components/ErrorMessage";
import ModalShell from "../../../shared/components/ModalShell";
import NotificationPreferenceFields from "./NotificationPreferenceFields";
import type { NotificationPreferences } from "../types/notification";

export default function NotificationPreferencesDialog({
  draft,
  saving,
  error,
  saved,
  onChange,
  onClose,
  onSave,
}: {
  draft: NotificationPreferences;
  saving: boolean;
  error: string;
  saved: boolean;
  onChange: (draft: NotificationPreferences) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <ModalShell
      aria-labelledby="notification-preferences-title"
      aria-describedby="notification-preferences-description"
      onEscapeKeyDown={onClose}
    >
      <section className="w-full max-w-lg rounded-[14px] border border-border bg-card p-5 shadow-xl">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h2 id="notification-preferences-title" className="text-[18px] font-bold text-foreground">
              Notification Preferences
            </h2>
            <p id="notification-preferences-description" className="mt-1 text-[11px] text-muted-foreground">
              Choose which in-app updates you want to receive.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preferences"
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </header>
        <div className="mt-4">
          <NotificationPreferenceFields
            preferences={draft}
            disabled={saving}
            onChange={(key, checked) =>
              onChange({ ...draft, [key]: checked })
            }
          />
        </div>
        {error && <ErrorMessage message={error} className="mt-3 text-sm text-red-600 dark:text-red-300" />}
        {saved && <p className="mt-3 text-[11px] font-medium text-green-700 dark:text-green-200" role="status">Preferences saved.</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-[8px] border border-border px-3 text-[11px] font-semibold text-muted-foreground hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="h-9 rounded-[8px] bg-brand-primary dark:text-brand-primary-foreground px-3 text-[11px] font-semibold text-white hover:bg-brand-primary-dark disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {saving ? "Saving..." : "Save preferences"}
          </button>
        </div>
      </section>
    </ModalShell>
  );
}
