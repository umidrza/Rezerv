import ModalShell from "./ModalShell";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  tone?: "danger" | "primary";
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  tone = "primary",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <ModalShell aria-labelledby="confirm-dialog-title" onEscapeKeyDown={onCancel}>
      <div className="w-full max-w-md rounded-[16px] border border-border bg-card p-6 text-card-foreground shadow-xl">
        <h2 id="confirm-dialog-title" className="text-xl font-bold text-foreground">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 rounded-lg border border-input bg-background px-4 text-sm font-semibold text-foreground hover:bg-surface-hover"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-11 rounded-lg px-4 text-sm font-semibold text-background ${
              tone === "danger"
                ? "bg-destructive hover:bg-destructive/90"
                : "bg-brand-primary text-brand-primary-foreground hover:bg-brand-primary-dark"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
