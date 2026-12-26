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
      <div className="w-full max-w-md rounded-[16px] border border-[#e4e4e7] bg-white p-6 shadow-xl">
        <h2 id="confirm-dialog-title" className="text-xl font-bold text-[#18181b]">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-11 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-11 rounded-lg px-4 text-sm font-semibold text-white ${
              tone === "danger"
                ? "bg-red-600 hover:bg-red-700"
                : "bg-orange-700 hover:bg-orange-800"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
