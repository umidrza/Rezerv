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
      className="inline-flex min-h-9 items-center gap-2 rounded-full border border-brand-primary/30 bg-brand-subtle px-3 text-sm font-medium text-brand-accent-text hover:bg-accent disabled:opacity-50"
      aria-label={`Remove ${label} filter`}
    >
      {label}
      <span aria-hidden="true">×</span>
    </button>
  );
}
