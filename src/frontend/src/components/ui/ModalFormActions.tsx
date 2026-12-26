import { Button } from "./button";

interface ModalFormActionsProps {
  saving: boolean;
  onCancel: () => void;
  submitLabel: string;
  savingLabel?: string;
  className?: string;
}

export default function ModalFormActions({
  saving,
  onCancel,
  submitLabel,
  savingLabel = "Saving...",
  className = "flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end sm:gap-3",
}: ModalFormActionsProps) {
  return (
    <div className={className}>
      <Button
        type="button"
        variant="outline"
        onClick={onCancel}
        disabled={saving}
        className="h-11 w-full rounded-lg px-4 text-sm font-medium text-slate-700 sm:w-auto"
      >
        Cancel
      </Button>
      <Button
        type="submit"
        disabled={saving}
        className="h-11 w-full rounded-lg bg-orange-700 px-4 text-sm font-semibold text-white hover:bg-orange-800 sm:w-auto"
      >
        {saving ? savingLabel : submitLabel}
      </Button>
    </div>
  );
}
