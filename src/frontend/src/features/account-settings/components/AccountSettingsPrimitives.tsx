import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";

export function SettingsCard({
  icon,
  title,
  description,
  trailing,
  className = "",
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  trailing?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`${className} rounded-[14px] border border-border bg-card p-5 shadow-sm sm:p-6`}>
      <div className="mb-4 flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-brand-primary">
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[14px] font-bold text-foreground">{title}</h2>
          <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
            {description}
          </p>
        </div>
        {trailing}
      </div>
      {children}
    </section>
  );
}

export function PasswordInput({
  label,
  value,
  onChange,
  autoComplete,
  minLength,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  minLength?: number;
}) {
  return (
    <label className="block text-[11px] font-semibold text-foreground">
      {label}
      <input
        type="password"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        minLength={minLength}
        required
        className="mt-1 h-10 w-full rounded-lg border border-border bg-card px-3 text-[12px] font-normal text-foreground outline-none focus:border-brand-primary focus:ring-2 focus:ring-ring"
      />
    </label>
  );
}

export function VerifiedChannel({
  icon,
  label,
  value,
  verified,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  verified: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="rounded-lg border border-border p-3">
      <div className="flex items-center gap-2 text-[12px] font-semibold text-foreground">
        {icon}
        {label}
      </div>
      <p className="mt-1 truncate text-[11px] text-muted-foreground">{value}</p>
      <span
        className={`mt-2 inline-flex items-center gap-1 text-[10px] font-semibold ${
          verified ? "text-emerald-700 dark:text-emerald-200" : "text-amber-700 dark:text-amber-200"
        }`}
      >
        {verified && <Check size={13} aria-hidden="true" />}
        {verified ? t("settings.verified") : t("settings.notVerified")}
      </span>
    </div>
  );
}

export function PrimaryButton({
  type,
  disabled,
  children,
}: {
  type: "button" | "submit";
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className="rounded-lg bg-brand-primary dark:text-brand-primary-foreground px-3 py-2.5 text-[11px] font-semibold text-white hover:bg-brand-primary-dark disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {children}
    </button>
  );
}
