interface FilterChipProps {
  label: string;
  onRemove: () => void;
  disabled?: boolean;
}

export default function FilterChip({
  label,
  onRemove,
  disabled = false,
}: FilterChipProps) {
  return (
    <button
      type="button"
      onClick={onRemove}
      disabled={disabled}
      className="inline-flex min-h-9 items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 text-sm font-medium text-orange-800 disabled:opacity-50"
      aria-label={`Remove ${label} filter`}
    >
      {label}
      <span aria-hidden="true">×</span>
    </button>
  );
}
